/**
 * Font management module.
 * Extracted from electron/main.ts during God File decomposition.
 */
import { app, net } from "electron";
import { unzipSync } from "fflate";
import path from "node:path";
import fs from "node:fs";
import { registerSecureIpcHandler } from "./shared.ts";
import { readWindowsFontFamilies } from "../font-registry.ts";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface DesktopFontEntry {
  id: string;
  family: string;
  fileName: string;
  dataUrl: string;
}

type DesktopFontsManifest = Record<string, { family: string }>;

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const FONT_FILE_EXTENSIONS = new Set([".ttf", ".otf", ".woff", ".woff2"]);

const DESKTOP_FONT_MIME_BY_EXT: Record<string, string> = {
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

const DEFAULT_SYSTEM_FONTS = [
  "Arial",
  "Calibri",
  "Comic Sans MS",
  "Georgia",
  "Segoe UI",
  "Tahoma",
  "Times New Roman",
  "Trebuchet MS",
  "Verdana",
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const sanitizeFontFamily = (value: string): string => {
  const normalized = value.replace(/[^a-zA-Z0-9\s._-]+/g, " ").replace(/\s+/g, " ").trim();
  if (!normalized) {
    return "Custom Font";
  }
  return normalized.slice(0, 96);
};

const sanitizeFontFileComponent = (value: string): string => {
  const normalized = value
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase();
  return normalized.slice(0, 80) || "custom-font";
};

const ensureDesktopFontsDir = (): string => {
  const fontsDir = path.join(app.getPath("userData"), "fonts");
  fs.mkdirSync(fontsDir, { recursive: true });
  return fontsDir;
};

const getDesktopFontsManifestPath = (): string => path.join(ensureDesktopFontsDir(), "manifest.json");

const readDesktopFontsManifest = (): DesktopFontsManifest => {
  const manifestPath = getDesktopFontsManifestPath();
  if (!fs.existsSync(manifestPath)) {
    return {};
  }

  try {
    const raw = fs.readFileSync(manifestPath, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") {
      return {};
    }
    const manifest: DesktopFontsManifest = {};
    for (const [fileName, meta] of Object.entries(parsed as Record<string, unknown>)) {
      if (!meta || typeof meta !== "object") {
        continue;
      }
      const family = typeof (meta as Record<string, unknown>).family === "string"
        ? String((meta as Record<string, unknown>).family)
        : "";
      const safeFamily = sanitizeFontFamily(family);
      if (!safeFamily) {
        continue;
      }
      manifest[fileName] = { family: safeFamily };
    }
    return manifest;
  } catch {
    return {};
  }
};

const writeDesktopFontsManifest = (manifest: DesktopFontsManifest): void => {
  const manifestPath = getDesktopFontsManifestPath();
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf8");
};

const buildDesktopFontDataUrl = (extension: string, fileBuffer: Buffer): string => {
  const mime = DESKTOP_FONT_MIME_BY_EXT[extension] ?? "application/octet-stream";
  const base64 = fileBuffer.toString("base64");
  return `data:${mime};base64,${base64}`;
};

const listDesktopSystemFonts = async (): Promise<string[]> => {
  const families = await readWindowsFontFamilies({ tempDir: app.getPath("temp") });
  return families.length > 0 ? families : DEFAULT_SYSTEM_FONTS;
};

const BUILT_IN_BOBBY_JONES_FONTS: readonly { family: string; fileName: string }[] = [
  { family: "Bobby Jones Soft", fileName: "Bobby Jones Soft.otf" },
  { family: "Bobby Jones Soft Outline", fileName: "Bobby Jones Soft Outline.otf" },
  { family: "Bobby Rough Soft", fileName: "Bobby Rough Soft.ttf" },
  { family: "Bobby Rough Soft Outline", fileName: "Bobby Rough Soft Outline.ttf" },
];

let bundledBobbyJonesFontsCache: DesktopFontEntry[] | null = null;

const listDesktopBundledFonts = (): DesktopFontEntry[] => {
  if (bundledBobbyJonesFontsCache) return bundledBobbyJonesFontsCache;
  // The licensed font archive is bundled as one resource file. It is not
  // extracted to disk or exposed as a standalone font download.
  const archivePath = path.join(
    app.getAppPath(),
    "resources",
    "fonts",
    "AiAN-Studio-Bobby-Jones-Assets.zip",
  );
  if (!fs.existsSync(archivePath)) return [];

  const archive = unzipSync(fs.readFileSync(archivePath));
  bundledBobbyJonesFontsCache = BUILT_IN_BOBBY_JONES_FONTS.flatMap(({ family, fileName }) => {
    const archiveEntry = archive[`fonts/bobby-jones/${fileName}`];
    if (!archiveEntry) return [];
    const extension = path.extname(fileName).toLowerCase();
    const buffer = Buffer.from(archiveEntry);
    return [{
      id: `builtin-bobby-jones:${fileName}`,
      family,
      fileName,
      dataUrl: buildDesktopFontDataUrl(extension, buffer),
    }];
  });
  return bundledBobbyJonesFontsCache;
};

const listDesktopCustomFonts = (): DesktopFontEntry[] => {
  const fontsDir = ensureDesktopFontsDir();
  const manifest = readDesktopFontsManifest();
  const entries: DesktopFontEntry[] = [];
  const nextManifest: DesktopFontsManifest = {};

  for (const fileName of fs.readdirSync(fontsDir)) {
    const fullPath = path.join(fontsDir, fileName);
    if (!fs.statSync(fullPath).isFile()) {
      continue;
    }

    const extension = path.extname(fileName).toLowerCase();
    if (!FONT_FILE_EXTENSIONS.has(extension)) {
      continue;
    }

    const buffer = fs.readFileSync(fullPath);
    const manifestFamily = manifest[fileName]?.family;
    const fallbackFamily = path.basename(fileName, extension).replace(/[_-]+/g, " ");
    const family = sanitizeFontFamily(manifestFamily ?? fallbackFamily);
    nextManifest[fileName] = { family };
    entries.push({
      id: fileName,
      family,
      fileName,
      dataUrl: buildDesktopFontDataUrl(extension, buffer),
    });
  }

  writeDesktopFontsManifest(nextManifest);
  return [...listDesktopBundledFonts(), ...entries].sort((a, b) => a.family.localeCompare(b.family, "pt-BR"));
};

// ---------------------------------------------------------------------------
// Optional recommended lettering pack (downloaded only after an explicit click)
// ---------------------------------------------------------------------------

interface RecommendedFontDefinition {
  family: string;
  googleFamily: string;
  fileName: string;
}

interface RecommendedFontPackInstallResult {
  installedFamilies: string[];
  existingFamilies: string[];
  failures: string[];
}

const RECOMMENDED_LETTERING_FONTS: readonly RecommendedFontDefinition[] = [
  // Clean comic lettering and dialogue.
  { family: "Comic Neue", googleFamily: "Comic Neue", fileName: "aian-lettering-comic-neue-regular.woff2" },
  { family: "Patrick Hand", googleFamily: "Patrick Hand", fileName: "aian-lettering-patrick-hand-regular.woff2" },
  { family: "Balsamiq Sans", googleFamily: "Balsamiq Sans", fileName: "aian-lettering-balsamiq-sans-regular.woff2" },
  { family: "Short Stack", googleFamily: "Short Stack", fileName: "aian-lettering-short-stack-regular.woff2" },
  { family: "Boogaloo", googleFamily: "Boogaloo", fileName: "aian-lettering-boogaloo-regular.woff2" },
  { family: "Pangolin", googleFamily: "Pangolin", fileName: "aian-lettering-pangolin-regular.woff2" },
  { family: "Itim", googleFamily: "Itim", fileName: "aian-lettering-itim-regular.woff2" },
  { family: "Mali", googleFamily: "Mali", fileName: "aian-lettering-mali-regular.woff2" },
  { family: "Grandstander", googleFamily: "Grandstander", fileName: "aian-lettering-grandstander-regular.woff2" },
  { family: "Delius", googleFamily: "Delius", fileName: "aian-lettering-delius-regular.woff2" },
  { family: "Handlee", googleFamily: "Handlee", fileName: "aian-lettering-handlee-regular.woff2" },
  // Handwritten Hangul/Latin options plus softer SFX faces.
  { family: "Nanum Pen Script", googleFamily: "Nanum Pen Script", fileName: "aian-lettering-nanum-pen-script-regular.woff2" },
  { family: "Gaegu", googleFamily: "Gaegu", fileName: "aian-lettering-gaegu-regular.woff2" },
  { family: "Gamja Flower", googleFamily: "Gamja Flower", fileName: "aian-lettering-gamja-flower-regular.woff2" },
  { family: "Hi Melody", googleFamily: "Hi Melody", fileName: "aian-lettering-hi-melody-regular.woff2" },
  { family: "Gowun Dodum", googleFamily: "Gowun Dodum", fileName: "aian-lettering-gowun-dodum-regular.woff2" },
  { family: "Kalam", googleFamily: "Kalam", fileName: "aian-lettering-kalam-regular.woff2" },
  { family: "Caveat", googleFamily: "Caveat", fileName: "aian-lettering-caveat-regular.woff2" },
  { family: "DynaPuff", googleFamily: "DynaPuff", fileName: "aian-lettering-dynapuff-regular.woff2" },
  { family: "Bangers", googleFamily: "Bangers", fileName: "aian-lettering-bangers-regular.woff2" },
  { family: "Rowdies", googleFamily: "Rowdies", fileName: "aian-lettering-rowdies-regular.woff2" },
  { family: "Dela Gothic One", googleFamily: "Dela Gothic One", fileName: "aian-lettering-dela-gothic-one-regular.woff2" },
  { family: "Creepster", googleFamily: "Creepster", fileName: "aian-lettering-creepster-regular.woff2" },
];

const OFL_FONT_COPYRIGHTS = [
  "Comic Neue: Copyright 2014 The Comic Neue Project Authors (https://github.com/crozynski/comicneue)",
  "Patrick Hand: Copyright (c) 2010-2012 Patrick Wagesreiter (mail@patrickwagesreiter.at)",
  "Balsamiq Sans: Copyright 2011 The Balsamiq Sans Project Authors (https://github.com/balsamiq/balsamiqsans)",
  "Boogaloo: Copyright (c) 2011, John Vargas Beltrán (www.johnvargasbeltran.com), with Reserved Font Name Boogaloo.",
  "Kalam: Copyright (c) 2014, Indian Type Foundry (info@indiantypefoundry.com).",
  "Caveat: Copyright 2014 The Caveat Project Authors (https://github.com/googlefonts/caveat)",
  "Bangers: Copyright 2010 The Bangers Project Authors (https://github.com/googlefonts/bangers)",
  "Short Stack: Copyright (c) 2011 by Sorkin Type Co (www.sorkintype.com); Reserved Font Name: Short Stack.",
  "Itim: Copyright (c) 2015, Cadson Demak; Copyright (c) 2014, Pablo Impallari.",
  "Pangolin: Copyright 2016 The Pangolin Project Authors (https://github.com/googlefonts/pangolin)",
  "Grandstander: Copyright 2020 The Grandstander Project Authors (https://github.com/Etcetera-Type-Co/Grandstander)",
  "Delius: Copyright (c) 2010, 2011, Natalia Raices; Copyright (c) 2011, Igino Marini. Reserved Font Names: Delia, Delia Unicase, Delius, Delius Unicase.",
  "Handlee: Copyright (c) 2011, Joe Prince, Vissol Ltd. Reserved Font Name: Handlee.",
  "Mali: Copyright 2018 The Mali Project Authors (https://github.com/cadsondemak/Mali)",
  "Nanum Pen Script: Copyright (c) 2010, NHN Corporation. Reserved Font Names include NanumPen and Naver NanumPen.",
  "DynaPuff: Copyright 2021 The DynaPuff Project Authors (https://github.com/googlefonts/dynapuff)",
  "Rowdies: Copyright 2018 The Rowdies Project Authors (https://github.com/magictype/rowdy)",
  "Dela Gothic One: Copyright 2020 The Dela Gothic Project Authors (https://github.com/syakuzen/DelaGothic)",
  "Creepster: Copyright (c) 2011, Font Diner, Inc (diner@fontdiner.com), with Reserved Font Name \"Creepster\"",
  "Gaegu: Copyright 2018 The Gaegu Project Authors.",
  "Gamja Flower: Copyright (c) YoonDesign Inc. All Rights Reserved.",
  "Hi Melody: Copyright (c) YoonDesign Inc. All Rights Reserved.",
  "Gowun Dodum: Copyright 2021 The Gowun Dodum Project Authors (https://github.com/yangheeryu/Gowun-Dodum)",
] as const;

const SIL_OPEN_FONT_LICENSE = `SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide development of collaborative font projects, to support the font creation efforts of academic and linguistic communities, and to provide a free and open framework in which fonts may be shared and improved in partnership with others.

The OFL allows the licensed fonts to be used, studied, modified and redistributed freely as long as they are not sold by themselves. The fonts, including any derivative works, can be bundled, embedded, redistributed and/or sold with any software provided that any reserved names are not used by derivative works. The fonts and derivatives, however, cannot be released under any other type of license. The requirement for fonts to remain under this license does not apply to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright Holder(s) under this license and clearly marked as such. This may include source files, build scripts and documentation.
"Reserved Font Name" refers to any names specified as such after the copyright statement(s).
"Original Version" refers to the collection of Font Software components as distributed by the Copyright Holder(s).
"Modified Version" refers to any derivative made by adding to, deleting, or substituting -- in part or in whole -- any of the components of the Original Version, by changing formats or by porting the Font Software to a new environment.
"Author" refers to any designer, engineer, programmer, technical writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining a copy of the Font Software, to use, study, copy, merge, embed, modify, redistribute, and sell modified and unmodified copies of the Font Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components, in Original or Modified Versions, may be sold by itself.
2) Original or Modified Versions of the Font Software may be bundled, redistributed and/or sold with any software, provided that each copy contains the above copyright notice and this license. These can be included either as stand-alone text files, human-readable headers or in the appropriate machine-readable metadata fields within text or binary files as long as those fields can be easily viewed by the user.
3) No Modified Version of the Font Software may use the Reserved Font Name(s) unless explicit written permission is granted by the corresponding Copyright Holder. This restriction only applies to the primary font name as presented to the users.
4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font Software shall not be used to promote, endorse or advertise any Modified Version, except to acknowledge the contribution(s) of the Copyright Holder(s) and the Author(s) or with their explicit written permission.
5) The Font Software, modified or unmodified, in part or in whole, must be distributed entirely under this license, and must not be distributed under any other license. The requirement for fonts to remain under this license does not apply to any document created using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM OTHER DEALINGS IN THE FONT SOFTWARE.`;

const writeRecommendedFontLicenseNotices = (fontsDir: string): void => {
  const copyrightNotice = OFL_FONT_COPYRIGHTS.join("\n");
  fs.writeFileSync(
    path.join(fontsDir, "SIL-OFL-1.1-fonts-license.txt"),
    `Recommended lettering font pack — license and copyright notices

${copyrightNotice}

${SIL_OPEN_FONT_LICENSE}
`,
    "utf8",
  );
};

const MAX_RECOMMENDED_FONT_BYTES = 12 * 1024 * 1024;
const GOOGLE_FONTS_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36";

const getLatinWoff2Url = (stylesheet: string): string => {
  const latinBlock = stylesheet.match(
    /\/\*\s*latin\s*\*\/([\s\S]*?)(?=\/\*\s*[a-z-]+\s*\*\/|$)/i,
  )?.[1];
  if (!latinBlock) {
    throw new Error("Google Fonts did not provide a Latin font subset.");
  }

  const match = latinBlock.match(
    /src:\s*url\((https:\/\/fonts\.gstatic\.com\/[^)\s]+)\)\s*format\(['"]woff2['"]\)/i,
  );
  if (!match?.[1]) {
    throw new Error("Google Fonts did not provide a WOFF2 font file.");
  }

  const fontUrl = new URL(match[1]);
  if (fontUrl.protocol !== "https:" || fontUrl.hostname !== "fonts.gstatic.com") {
    throw new Error("Unexpected font download host.");
  }
  return fontUrl.toString();
};

const installRecommendedLetteringPack = async (): Promise<RecommendedFontPackInstallResult> => {
  const fontsDir = ensureDesktopFontsDir();
  const manifest = readDesktopFontsManifest();
  const installedFamilies: string[] = [];
  const existingFamilies: string[] = [];
  const failures: string[] = [];

  for (const font of RECOMMENDED_LETTERING_FONTS) {
    try {
      const filePath = path.join(fontsDir, font.fileName);
      if (fs.existsSync(filePath)) {
        const existing = fs.readFileSync(filePath);
        if (existing.subarray(0, 4).toString("ascii") !== "wOF2") {
          throw new Error("The cached font file is invalid. Remove it and try again.");
        }
        manifest[font.fileName] = { family: font.family };
        existingFamilies.push(font.family);
        continue;
      }

      const cssUrl = new URL("https://fonts.googleapis.com/css2");
      cssUrl.searchParams.set("family", `${font.googleFamily}:wght@400`);
      cssUrl.searchParams.set("display", "swap");
      const cssResponse = await net.fetch(cssUrl.toString(), {
        headers: { "User-Agent": GOOGLE_FONTS_USER_AGENT },
      });
      if (!cssResponse.ok) {
        throw new Error(`Google Fonts stylesheet request failed (${cssResponse.status}).`);
      }

      const fontUrl = getLatinWoff2Url(await cssResponse.text());
      const fontResponse = await net.fetch(fontUrl, {
        headers: { "User-Agent": GOOGLE_FONTS_USER_AGENT },
      });
      if (!fontResponse.ok) {
        throw new Error(`Font download failed (${fontResponse.status}).`);
      }
      const responseUrl = new URL(fontResponse.url || fontUrl);
      if (responseUrl.protocol !== "https:" || responseUrl.hostname !== "fonts.gstatic.com") {
        throw new Error("Unexpected font download redirect.");
      }

      const bytes = Buffer.from(await fontResponse.arrayBuffer());
      if (
        bytes.length < 256 ||
        bytes.length > MAX_RECOMMENDED_FONT_BYTES ||
        bytes.subarray(0, 4).toString("ascii") !== "wOF2"
      ) {
        throw new Error("Downloaded font failed WOFF2 validation.");
      }

      fs.writeFileSync(filePath, bytes, { flag: "wx" });
      manifest[font.fileName] = { family: font.family };
      installedFamilies.push(font.family);
    } catch (error) {
      failures.push(
        `${font.family}: ${error instanceof Error ? error.message : "download failed"}`,
      );
    }
  }

  writeDesktopFontsManifest(manifest);
  writeRecommendedFontLicenseNotices(fontsDir);
  return { installedFamilies, existingFamilies, failures };
};

// ---------------------------------------------------------------------------
// IPC handler setup
// ---------------------------------------------------------------------------

const setupDesktopFontIpcHandlers = (): void => {
  registerSecureIpcHandler<{ system: string[]; custom: DesktopFontEntry[] }>(
    "desktop-api:fonts:list",
    async () => {
      return {
        system: await listDesktopSystemFonts(),
        custom: listDesktopCustomFonts(),
      };
    },
  );

  registerSecureIpcHandler<RecommendedFontPackInstallResult>(
    "desktop-api:fonts:install-recommended",
    async () => installRecommendedLetteringPack(),
  );

  registerSecureIpcHandler<{ entry: DesktopFontEntry }>(
    "desktop-api:fonts:import",
    async (value) => {
      const payload = (value ?? {}) as Record<string, unknown>;
      const fileName = typeof payload.fileName === "string" ? payload.fileName.trim() : "";
      const contentBase64 = typeof payload.contentBase64 === "string" ? payload.contentBase64.trim() : "";
      const providedFamily = typeof payload.family === "string" ? payload.family.trim() : "";

      if (!fileName || !contentBase64) {
        throw new Error("Invalid font payload.");
      }

      const extension = path.extname(fileName).toLowerCase();
      if (!FONT_FILE_EXTENSIONS.has(extension)) {
        throw new Error("Unsupported font format. Use TTF, OTF, WOFF, or WOFF2.");
      }

      let buffer: Buffer;
      try {
        buffer = Buffer.from(contentBase64, "base64");
      } catch {
        throw new Error("Invalid font content.");
      }

      if (buffer.length < 256 || buffer.length > 12 * 1024 * 1024) {
        throw new Error("Invalid font size.");
      }

      const family = sanitizeFontFamily(
        providedFamily || path.basename(fileName, extension).replace(/[_-]+/g, " "),
      );
      const baseComponent = sanitizeFontFileComponent(path.basename(fileName, extension));
      const uniqueFileName = `${baseComponent}-${Date.now()}${extension}`;
      const fontsDir = ensureDesktopFontsDir();
      const finalPath = path.join(fontsDir, uniqueFileName);
      fs.writeFileSync(finalPath, buffer, { flag: "wx" });

      const manifest = readDesktopFontsManifest();
      manifest[uniqueFileName] = { family };
      writeDesktopFontsManifest(manifest);

      return {
        entry: {
          id: uniqueFileName,
          family,
          fileName: uniqueFileName,
          dataUrl: buildDesktopFontDataUrl(extension, buffer),
        },
      };
    },
  );
};

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

export {
  type DesktopFontEntry,
  type DesktopFontsManifest,
  FONT_FILE_EXTENSIONS,
  DESKTOP_FONT_MIME_BY_EXT,
  DEFAULT_SYSTEM_FONTS,
  sanitizeFontFamily,
  sanitizeFontFileComponent,
  ensureDesktopFontsDir,
  getDesktopFontsManifestPath,
  readDesktopFontsManifest,
  writeDesktopFontsManifest,
  buildDesktopFontDataUrl,
  listDesktopSystemFonts,
  listDesktopCustomFonts,
  listDesktopBundledFonts,
  BUILT_IN_BOBBY_JONES_FONTS,
  setupDesktopFontIpcHandlers,
  installRecommendedLetteringPack,
  getLatinWoff2Url,
  RECOMMENDED_LETTERING_FONTS,
};
