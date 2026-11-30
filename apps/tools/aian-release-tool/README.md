# AiAN Release Tool

An internal Tauri utility for building AiAN Studio desktop releases and optional runtime/site artifacts. This tool is for maintainers and is not part of the end-user desktop application.

## Capabilities
- Build the Windows desktop installer from the Tauri workspace.
- Build mini-backend runtime artifacts for selected CPU/GPU profiles.
- Optionally publish runtime artifacts to a deployment target supplied by the maintainer.
- Optionally deploy the AiAN landing site after an explicit host and remote path are configured.
- Stream task progress and logs in one desktop utility.

No deployment hostname, domain, SSH destination or remote directory is baked into the application. Deployment commands are unavailable until the relevant `AIAN_*` environment variables are configured.

## Usage

```bash
bun install
bun run --filter @aian/release-tool tauri dev
bun run --filter @aian/release-tool tauri build
```

## Configuration

Copy `.env.example` and set only the deployment targets you control.

| Variable | Purpose |
| --- | --- |
| `AIAN_DEPLOY_HOST` | Host for runtime artifact publishing |
| `AIAN_DEPLOY_USER` | SSH user |
| `AIAN_DEPLOY_ROOT` | Remote root for update/runtime artifacts |
| `AIAN_DEPLOY_SSH_KEY` | SSH private-key path |
| `AIAN_SITE_SOURCE_DIR` | Local landing-site source directory |
| `AIAN_SITE_HOST` | Host header for site verification |
| `AIAN_SITE_DEPLOY_PATH` | Remote directory for the site |
| `BUILD_VERSION` | Build version label |
| `UPDATE_CHANNEL` | Update channel (stable/beta) |

Remote publishing settings default to empty. They must be explicitly configured before a deploy action can run.
