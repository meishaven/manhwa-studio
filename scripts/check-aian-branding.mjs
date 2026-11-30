import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const allowlistedDocs = new Set([
  "docs/AIAN_STUDIO_INDEPENDENCE_AUDIT.md",
  "docs/AIAN_STUDIO_1.0.6_REDESIGN.md",
]);

const publicRoots = [
  "README.md",
  "apps/electron/README.md",
  "apps/tauri/README.md",
  "apps/tauri/README.es.md",
  "apps/tauri/README.ja.md",
  "apps/tauri/README.pt-BR.md",
  "apps/landing/",
  "apps/tools/aian-release-tool/",
  "packages/interface/src/",
  "packages/ui/src/",
  "docs/AIAN_STUDIO_BRAND.md",
  "docs/AIAN_STUDIO_ROADMAP.md",
  "docs/THIRD-PARTY-NOTICES.md",
];

const forbidden = [
  ["former product name", /KŌMA\s+Studio/giu],
  ["former product name", /KOMA\s+Studio/giu],
  ["former build-tool name", /KŌMA\s+Build\s+Tool/giu],
  ["former build-tool name", /KOMA\s+Build\s+Tool/giu],
  ["former website", /koma-studio\.site/giu],
  ["former chat host", /chat\.koma-studio\.site/giu],
  ["former repository", /github\.com\/klaus-2\/koma-studio/giu],
  ["former community invite", /discord\.gg\/tzaV2efD4e/giu],
];

const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0")
  .filter(Boolean);

const inScope = (file) =>
  publicRoots.some((root) => root.endsWith("/") ? file.startsWith(root) : file === root);

const textExtensions = /\.(?:[cm]?[jt]sx?|css|scss|html?|mdx?|json|ya?ml|toml|rs|py|sh|bat|ps1|txt|svg|svelte)$/iu;
const violations = [];

for (const file of files) {
  if (!inScope(file) || allowlistedDocs.has(file) || !textExtensions.test(file)) continue;

  let content;
  try {
    content = readFileSync(path.resolve(file), "utf8");
  } catch (error) {
    console.error(`Unable to read ${file}: ${error.message}`);
    process.exitCode = 2;
    continue;
  }

  for (const [label, pattern] of forbidden) {
    pattern.lastIndex = 0;
    let match;
    while ((match = pattern.exec(content)) !== null) {
      const line = content.slice(0, match.index).split("\n").length;
      violations.push({ file, line, label, match: match[0] });
      if (match[0].length === 0) pattern.lastIndex++;
    }
  }
}

if (violations.length) {
  for (const item of violations) {
    console.error(`::error file=${item.file},line=${item.line}::${item.label}: ${item.match}`);
  }
  console.error(`AiAN identity check failed with ${violations.length} inherited public reference(s).`);
  process.exit(1);
}

console.log(`AiAN identity check passed across ${files.filter(inScope).length} public/product files.`);
