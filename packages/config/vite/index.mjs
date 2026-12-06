import { readFileSync } from "node:fs";

export const APP_VERSION_DEFINE_KEY = "__KOMA_APP_VERSION__";

export function readShellVersion(shellUrl, manifestName = "package.json") {
  const raw = JSON.parse(readFileSync(new URL(manifestName, shellUrl), "utf8"));
  const version = typeof raw.version === "string" ? raw.version.trim() : "";

  if (version.length === 0) {
    throw new Error(
      `${new URL(manifestName, shellUrl).href} has no non-empty "version". A shell without a version ` +
      "cannot compare itself against a release, so the build fails here instead of injecting a " +
      "placeholder the updater would treat as a real install.",
    );
  }

  return version;
}

export function appVersionDefine(
  shellUrl,
  manifestName = "package.json",
  versionOverride = process.env.AIAN_APP_VERSION_OVERRIDE,
) {
  const override = typeof versionOverride === "string" ? versionOverride.trim() : "";
  const version = override || readShellVersion(shellUrl, manifestName);
  if (!version || /\\s/.test(version)) {
    throw new Error("AIAN_APP_VERSION_OVERRIDE must be a non-empty version string without whitespace.");
  }
  return { [APP_VERSION_DEFINE_KEY]: JSON.stringify(version) };
}
