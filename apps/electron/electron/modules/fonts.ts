/**
 * Font management module.
 * Extracted from electron/main.ts during God File decomposition.
 */
import { app, net } from "electron";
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
  return entries.sort((a, b) => a.family.localeCompare(b.family, "pt-BR"));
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
  { family: "Comic Neue", googleFamily: "Comic Neue", fileName: "aian-lettering-comic-neue-regular.woff2" },
  { family: "Patrick Hand", googleFamily: "Patrick Hand", fileName: "aian-lettering-patrick-hand-regular.woff2" },
  { family: "Kalam", googleFamily: "Kalam", fileName: "aian-lettering-kalam-regular.woff2" },
  { family: "Caveat", googleFamily: "Caveat", fileName: "aian-lettering-caveat-regular.woff2" },
  { family: "Bangers", googleFamily: "Bangers", fileName: "aian-lettering-bangers-regular.woff2" },
  { family: "Short Stack", googleFamily: "Short Stack", fileName: "aian-lettering-short-stack-regular.woff2" },
];

const MAX_RECOMMENDED_FONT_BYTES = 12 * 1024 * 1024;
const GOOGLE_FONTS_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36";

const getLatinWoff2Url = (stylesheet: string): string => {
  const latinBlock = stylesheet.match(
    /\/\*\\s*latin\\s*\\*\/([\\s\\S]*?)(?=\/\\*\\s*[a-z-]+\\s*\\*\/|$)/i,
  )?.[1];
  if (!latinBlock) {
    throw new Error("Google Fonts did not provide a Latin font subset.");
  }

  const match = latinBlock.match(
    /src:\\s*url\\((https:\\/\\/fonts\\.gstatic\\.com\\/[^)\\s]+)\\)\\s*format\\(['"]woff2['"]\\)/i,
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
      const cssResponse = await net.fetch(cssUrl, {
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
  setupDesktopFontIpcHandlers,
  installRecommendedLetteringPack,
  getLatinWoff2Url,
  RECOMMENDED_LETTERING_FONTS,
};
