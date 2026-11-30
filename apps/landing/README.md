# AiAN Studio Website

This package builds the static AiAN Studio project website. The public homepage and legal pages are maintained in `src/`.

## Build

From the repository root:

```bash
bun install
bun run --filter @koma/landing build
```

The output is written to `out/`. No public domain is assumed; set `NEXT_PUBLIC_SITE_URL` only after an AiAN domain is configured.

## Project destinations

- Source: https://github.com/meishaven/manhwa-studio
- Releases: https://github.com/meishaven/manhwa-studio/releases
- Issues: https://github.com/meishaven/manhwa-studio/issues
- Documentation: https://github.com/meishaven/manhwa-studio/tree/main/docs

Community and custom-domain links are intentionally omitted until official destinations exist.

## License and attribution

See the repository root [LICENSE](../../LICENSE) and [third-party notices](../../docs/THIRD-PARTY-NOTICES.md). Required upstream notices remain with any covered source or assets.
