# Contributing to AiAN Studio

AiAN Studio is developed in the public repository: https://github.com/meishaven/manhwa-studio.

## Where to contribute

- Desktop app and processing issues: https://github.com/meishaven/manhwa-studio/issues
- Source code and pull requests: https://github.com/meishaven/manhwa-studio/pulls
- Product direction: https://github.com/meishaven/manhwa-studio/blob/main/docs/AIAN_STUDIO_ROADMAP.md

There is no official Discord or separate community website configured at this time. Please use the repository issue tracker for reproducible bugs and feature proposals.

## Local development

The website is a Next.js static export in `apps/landing`. From the repository root:

```bash
bun install
bun run --filter @koma/landing dev
bun run --filter @koma/landing build
```

Follow the root [README](../../README.md), [brand guide](../../docs/AIAN_STUDIO_BRAND.md), and [third-party notices](../../docs/THIRD-PARTY-NOTICES.md). Keep required license and attribution notices intact.
