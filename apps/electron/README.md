# AiAN Studio — Desktop Application

AiAN Studio is a local-first, manhwa-focused desktop production workspace for taking chapters from source pages through OCR, Korean-to-English translation, cleanup, typesetting and export.

## Product workflow
1. **Library** — open a local project or connect to the configured Supabase chapter library.
2. **Read and inspect** — browse a chapter, navigate pages and select speech bubbles or visual regions.
3. **Recognize** — run a compatible local or cloud OCR provider and review the detected text.
4. **Translate** — translate Korean into English, preserve the source text and make manual corrections.
5. **Clean** — remove original lettering while protecting the artwork.
6. **Typeset and export** — position translated lettering, review the result and export the chapter.

The 1.0.6 redesign is specified in [the product redesign brief](../../docs/AIAN_STUDIO_1.0.6_REDESIGN.md).

## Local-first operation
- Local models remain supported and cloud providers are optional.
- Model downloads are cached on the user's machine.
- Heavy OCR and image-processing work runs outside the renderer's interaction loop.
- Users retain control over models, stage order, manual review and export.
- Supabase is an optional library connection; the app must not silently change or delete remote data.

## Supported areas
| Area | Purpose |
| --- | --- |
| Library and chapters | Organize local projects and connected chapter records |
| AIO workflow | Run or review detection, OCR, translation, segmentation, cleaning and typesetting |
| Translator | Review source text, OCR results and English output |
| Cleaner / Redraw | Remove source lettering and repair artwork |
| Typesetter | Adjust fonts, layout, alignment, spacing, effects and placement |
| Chapter tools | Stitch, split, enhance and optimize long chapters |
| Watermark tools | Detect and manage page marks |
| Models and settings | Configure local/cloud providers, hardware fit and preferences |

## Development
The repository is a Bun workspace. The Electron desktop shell is in apps/electron, the shared interface is in packages/interface, and the local AI backend is in packages/mini-backend.

Requirements and commands:
~~~~bash
bun install
bun run dev:electron
bun run lint
bun run typecheck
bun run test
bun run build
~~~~

## Project links
- [Source repository](https://github.com/meishaven/manhwa-studio)
- [Releases](https://github.com/meishaven/manhwa-studio/releases)
- [Issues and bug reports](https://github.com/meishaven/manhwa-studio/issues)
- [Product roadmap](../../docs/AIAN_STUDIO_ROADMAP.md)

The project website and custom domain are intentionally not configured yet.
