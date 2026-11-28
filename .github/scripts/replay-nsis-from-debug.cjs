"use strict";

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

function findValuesByKey(root, wantedKey, found = [], location = []) {
  if (Array.isArray(root)) {
    root.forEach((value, index) => findValuesByKey(value, wantedKey, found, [...location, String(index)]));
  } else if (root && typeof root === "object") {
    for (const [key, value] of Object.entries(root)) {
      if (key === wantedKey) found.push({ value, location: [...location, key] });
      findValuesByKey(value, wantedKey, found, [...location, key]);
    }
  }
  return found;
}

function nsisEscapeString(value) {
  return String(value)
    .replace(/\r\n|\r|\n/g, " ")
    .replace(/\$(?![{(])/g, "$$$$")
    .replace(/"/g, '$\\"')
    .replace(/`/g, "$\\`");
}

function makeArgs({ appDir, buildResourcesDir, archivePath, outputPath, uninstallerPath, packageVersion }) {
  const productName = "AiAN Studio";
  const version = packageVersion;
  const definitions = [
    ["APP_ID", "com.aian-studio.desktop"],
    ["APP_GUID", "9bf45d95-fc4b-5ead-9091-a5c0c4e44088"],
    ["UNINSTALL_APP_KEY", "9bf45d95-fc4b-5ead-9091-a5c0c4e44088"],
    ["PRODUCT_NAME", productName],
    ["PRODUCT_FILENAME", productName],
    ["APP_FILENAME", productName],
    ["APP_DESCRIPTION", "AiAN Studio - local-first manhwa translation and scanlation workspace"],
    ["VERSION", version],
    ["PROJECT_DIR", appDir],
    ["BUILD_RESOURCES_DIR", buildResourcesDir],
    ["APP_PACKAGE_NAME", "@koma\\electron"],
    ["UNINSTALL_URL_HELP", "https://github.com/meishaven/manhwa-studio"],
    ["UNINSTALL_URL_INFO_ABOUT", "https://github.com/meishaven/manhwa-studio"],
    ["UNINSTALL_URL_UPDATE_INFO", "https://github.com/meishaven/manhwa-studio"],
    ["UNINSTALL_URL_README", "https://github.com/meishaven/manhwa-studio"],
    ["MUI_ICON", path.join(buildResourcesDir, "windows", "icon.ico")],
    ["MUI_UNICON", path.join(buildResourcesDir, "windows", "icon.ico")],
    ["APP_64", archivePath],
    ["APP_64_NAME", path.basename(archivePath)],
    ["APP_64_HASH", crypto.createHash("sha512").update(fs.readFileSync(archivePath)).digest("hex").toUpperCase()],
    ["APP_64_UNPACKED_SIZE", "1647264"],
    ["COMPANY_NAME", productName],
    ["APP_INSTALLER_STORE_FILE", "@komaelectron-updater\\installer.exe"],
    ["COMPRESSION_METHOD", "7z"],
    ["MULTIUSER_INSTALLMODE_ALLOW_ELEVATION", null],
    ["INSTALL_MODE_PER_ALL_USERS", null],
    ["INSTALL_MODE_PER_ALL_USERS_REQUIRED", null],
    ["allowToChangeInstallationDirectory", null],
    ["SHORTCUT_NAME", productName],
    ["UNINSTALL_DISPLAY_NAME", productName + " " + version],
    ["RECREATE_DESKTOP_SHORTCUT", null],
    ["MUI_WELCOMEFINISHPAGE_BITMAP", "$" + "{NSISDIR}\\Contrib\\Graphics\\Wizard\\nsis3-metro.bmp"],
    ["MUI_UNWELCOMEFINISHPAGE_BITMAP", "$" + "{NSISDIR}\\Contrib\\Graphics\\Wizard\\nsis3-metro.bmp"],
    ["UNINSTALLER_ICON", path.join(buildResourcesDir, "windows", "icon.ico")],
    ["ESTIMATED_SIZE", "1647263"],
    ["BUILD_UNINSTALLER", null],
    ["UNINSTALLER_OUT_FILE", uninstallerPath],
  ];

  const args = ["-WX", "-INPUTCHARSET", "UTF8"];
  for (const [name, value] of definitions) {
    args.push(value == null ? `-D${name}` : `-D${name}=${nsisEscapeString(value)}`);
  }

  const versionKeys = [
    `/LANG=1033 ProductName "${productName}"`,
    `/LANG=1033 ProductVersion "${version}"`,
    `/LANG=1033 LegalCopyright "Copyright © 2026 ${productName}"`,
    `/LANG=1033 FileDescription "AiAN Studio - local-first manhwa translation and scanlation workspace"`,
    `/LANG=1033 FileVersion "${version}"`,
    `/LANG=1033 CompanyName "${productName}"`,
  ];

  const commands = [
    `-XOutFile "${outputPath}"`,
    `-XVIProductVersion ${version}.0`,
    ...versionKeys.map(value => `-XVIAddVersionKey ${value}`),
    "-XUnicode true",
    "-XSetCompress off",
    "-PPO",
    "-",
  ];
  return [...args, ...commands];
}

async function main() {
  const debugFile = process.argv[2];
  const nodeModules = process.argv[3];
  if (!debugFile || !nodeModules) throw new Error("Usage: replay-nsis-from-debug.cjs <builder-debug.yml> <npx-node_modules>");

  const yaml = require(path.join(nodeModules, "js-yaml"));
  const { spawnAndWriteWithOutput } = require(path.join(nodeModules, "builder-util"));
  if (typeof spawnAndWriteWithOutput !== "function") {
    throw new Error("The npx builder-util package does not export spawnAndWriteWithOutput.");
  }

  const parsed = yaml.load(fs.readFileSync(debugFile, "utf8"));
  const scriptEntries = findValuesByKey(parsed, "script").filter(item => typeof item.value === "string");
  if (scriptEntries.length === 0) {
    throw new Error("No NSIS script string was found in builder-debug.yml. Root keys: " + Object.keys(parsed || {}).join(", "));
  }

  const workspace = process.env.GITHUB_WORKSPACE || process.cwd();
  const appDir = path.join(workspace, "apps", "electron");
  const buildResourcesDir = path.join(appDir, "resources");
  const releaseDir = path.join(appDir, "release-desktop", "ci");
  const archivePath = path.join(releaseDir, "@komaelectron-1.0.3-x64.nsis.7z");
  const packageJson = JSON.parse(fs.readFileSync(path.join(appDir, "package.json"), "utf8"));
  const diagnosticDir = path.join(process.env.RUNNER_TEMP, "AiANStudioDiagnostics");
  fs.mkdirSync(diagnosticDir, { recursive: true });
  const outputPath = path.join(process.env.RUNNER_TEMP, "AiAN-Studio-NSIS-replay.exe");
  const uninstallerPath = path.join(process.env.RUNNER_TEMP, "AiAN-Studio-NSIS-replay.__uninstaller.exe");
  const cacheRoot = path.join(process.env.LOCALAPPDATA, "electron-builder", "Cache", "nsis@1.2.1");
  const bundleCandidates = fs.readdirSync(cacheRoot).map(name => path.join(cacheRoot, name)).filter(dir => fs.existsSync(path.join(dir, "makensis.cmd")));
  const bundleDir = bundleCandidates.find(dir => path.basename(dir).includes("wfwns")) || bundleCandidates[0];
  if (!bundleDir) throw new Error("Could not locate the same electron-builder NSIS cache bundle.");
  const makensis = path.join(bundleDir, "makensis.cmd");
  const cwd = path.join(nodeModules, "app-builder-lib", "templates", "nsis");

  const args = makeArgs({
    appDir,
    buildResourcesDir,
    archivePath,
    outputPath,
    uninstallerPath,
    packageVersion: packageJson.version,
  });

  console.log("Builder debug file:", debugFile);
  console.log("NSIS script entries:", scriptEntries.map(item => ({ path: item.location.join("."), length: item.value.length })));
  console.log("electron-builder npx node_modules:", nodeModules);
  console.log("builder-util module:", require.resolve(path.join(nodeModules, "builder-util")));
  console.log("cross-spawn resolved by builder-util:", require.resolve("cross-spawn", { paths: [path.join(nodeModules, "builder-util")] }));
  console.log("NSIS wrapper:", makensis);
  console.log("NSIS wrapper SHA256:", crypto.createHash("sha256").update(fs.readFileSync(makensis)).digest("hex"));
  console.log("NSIS binary SHA256:", crypto.createHash("sha256").update(fs.readFileSync(path.join(bundleDir, "windows", "makensis.exe"))).digest("hex"));
  console.log("Archive SHA512:", crypto.createHash("sha512").update(fs.readFileSync(archivePath)).digest("hex").toUpperCase());
  console.log("Replayed CLI argument count:", args.length);

  const reports = [];
  for (let index = 0; index < scriptEntries.length; index++) {
    const script = scriptEntries[index].value;
    const scriptFile = path.join(diagnosticDir, `AiAN-Studio-NSIS-replay-${index + 1}.nsi`);
    fs.writeFileSync(scriptFile, script, "utf8");
    console.log(`=== Replay actual builder NSIS script ${index + 1}/${scriptEntries.length} (${script.length} chars) ===`);
    try {
      const result = await spawnAndWriteWithOutput(makensis, args, script, { cwd });
      reports.push({ index, success: true, stdout: result.stdout, stderr: result.stderr, scriptFile });
      console.log("NSIS_BUILDER_UTIL_REPLAY=PASSED");
      console.log("Replay stdout tail:", result.stdout.split(/\r?\n/).slice(-20).join("\n"));
      console.log("Replay stderr tail:", result.stderr.split(/\r?\n/).slice(-20).join("\n"));
    } catch (error) {
      reports.push({ index, success: false, message: error.message, stdout: error.stdout, stderr: error.stderr, scriptFile });
      console.error("NSIS_BUILDER_UTIL_REPLAY=FAILED");
      console.error(error.message);
      if (error.stdout) console.error("Replay stdout tail:", String(error.stdout).split(/\r?\n/).slice(-30).join("\n"));
      if (error.stderr) console.error("Replay stderr tail:", String(error.stderr).split(/\r?\n/).slice(-30).join("\n"));
    }
  }

  const reportPath = path.join(diagnosticDir, "nsis-builder-util-replay.json");
  fs.writeFileSync(reportPath, JSON.stringify(reports.map(item => ({ ...item, stdout: item.stdout?.slice(-20000), stderr: item.stderr?.slice(-20000) })), null, 2));
}

main().catch(error => {
  console.error("NSIS replay diagnostic error:", error.stack || error.message);
  process.exitCode = 0; // diagnostic only; the original Windows build failure remains authoritative
});
