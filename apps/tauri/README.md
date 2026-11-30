# AiAN Studio — Tauri Workspace (Experimental)

This directory contains an alternate Tauri desktop shell for AiAN Studio. It is an engineering workspace, not the currently supported Windows installer channel. The released Windows desktop app is built from `apps/electron`.

## Product workflow

The shared interface and local processing backend support:
- Manhwa page and chapter import.
- Text detection and Korean OCR.
- Local or user-configured cloud translation.
- Source lettering cleanup and artwork repair.
- Typesetting, manual review and export.
- Optional Supabase-backed series and chapter browsing.

The Tauri shell is being evaluated separately. Its packaging, updater and platform-specific behavior must be verified before it replaces the Electron release channel.

## Architecture

- `src-tauri/`: Rust desktop shell, IPC and Tauri plugins.
- `../electron/`: current supported Windows release shell.
- `../../packages/interface/`: shared React interface.
- `../../packages/mini-backend/`: local Python processing service.

## Requirements

- Bun 1.4 or newer.
- Node.js 22.18 or newer.
- Rust toolchain and the Tauri 2 prerequisites for your operating system.
- Python 3.11 or newer for local processing.

## Run locally

From the repository root:

```bash
bun install
cd apps/tauri
bun run tauri:dev
```

The development gate checks and provisions the local Python backend when required. For interface-only work, use `bun run dev`.

## Build and verification

```bash
bun run typecheck
bun run test
bun run build
bun run release:win
```

The release script creates Tauri Windows packages. Do not distribute those packages as the official AiAN Windows release until the alternate shell's installer, upgrade path, updater signature and migration behavior have passed their own checks.

## Project resources

- [AiAN Studio source](https://github.com/meishaven/manhwa-studio)
- [Windows releases](https://github.com/meishaven/manhwa-studio/releases)
- [Issue tracker](https://github.com/meishaven/manhwa-studio/issues)
- [Product redesign specification](../../docs/AIAN_STUDIO_1.0.6_REDESIGN.md)
- [Third-party notices](../../docs/THIRD-PARTY-NOTICES.md)

## License and compatibility

The repository retains required MIT and third-party notices for upstream-derived material and dependencies. Technical compatibility identifiers may remain internally until a tested migration path exists; they are not public product names or service endpoints.
