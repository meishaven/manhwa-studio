# AiAN Studio — Product Roadmap

## 1.0.6 — Full redesign and independent product identity

AiAN Studio 1.0.6 is the full product reset, not a cosmetic patch. The goal is an original manhwa-first production environment with its own desktop experience, design system, website, repository presentation and release identity.

The approved direction is library-first: the app opens to Library / Home; opening a chapter enters a dedicated production workspace with a central page canvas, page rail and contextual resizable inspector.

The 1.0.6 work is governed by [the Full Redesign and Independence specification](./AIAN_STUDIO_1.0.6_REDESIGN.md) and [the Brand and Product Identity guide](./AIAN_STUDIO_BRAND.md).

### Core commitments
- Replace the dense dashboard with a simpler library-first home.
- Build a dedicated chapter workspace for vertical manhwa and page collections.
- Make the canvas the main focus, with resizable/collapsible panels and useful movable dialogs.
- Integrate bubble selection, Korean OCR, English translation, cleanup and typesetting into a connected review flow.
- Remove laggy custom cursor behavior and excessive motion/blur.
- Build one coherent, accessible component system with dark/light themes.
- Keep the app responsive on older Windows PCs through virtualization, lazy loading and conservative image/model resource handling.
- Preserve current product capabilities, local models, fonts, export tools and Supabase library behavior.
- Remove inherited KOMA product branding, site destinations, support links, assets and public-facing surfaces.
- Preserve required MIT and third-party license notices and upstream attribution.

## Existing feature priorities to carry through the redesign

### Backup and restore
- Extend workspace backup/restore with a clear portable export/import.
- Include workspace preferences, translation settings, OCR presets, custom stage selections and UI settings.
- Offer an explicit choice about including model files; do not silently duplicate large weights.
- Never export provider secrets by default. If secret export is ever supported, require an encrypted archive and explicit opt-in.
- Validate a backup before restore, show what will be replaced, and keep an automatic pre-restore safety snapshot.

### Supabase library
- Add series/chapter search, sorting and filtering.
- Show series covers when valid URLs exist.
- Show accurate page counts and distinguish empty, incomplete and unknown metadata.
- Preserve the current read-only importer contract unless a separately approved data-management feature is implemented.
- Do not change Supabase tables, records, storage objects or keys without a separately designed and tested migration.

### Korean OCR and translation QA
- Show provider confidence only when supplied reliably.
- Let users mark uncertain bubbles and revisit them in a review queue.
- Show original Korean, OCR result and English translation side by side.
- Preserve original source text and region geometry for correction and recovery.
- Avoid inventing scores or reporting preflight success as successful recognition.

### Processing queue and older-PC safety
- Build on existing progress, abort and batch controls.
- Add memory-aware concurrency recommendations and per-job retry/history.
- Default conservatively on lower-memory systems; let users opt into higher concurrency.
- Keep cancellation safe and show which pages/stages completed.

### Releases and version history
- Publish clear release notes for stable builds.
- Add an in-app What's New view with important fixes and model downloads.
- Keep semantic version and build number consistent across app, installer and release tag.
- Test the Windows installer and 1.0.5-to-1.0.6 data continuity before public distribution.

## Independence and future website
- The AiAN landing site must be original and use only AiAN-approved copy, assets and GitHub destinations.
- The future custom domain will be supplied by the user. Until then, the site URL must be configuration-driven and must not point to any former KOMA domain.
- Replace old KOMA website, Discord, chat, release, support and repository links with AiAN-owned destinations; leave unconfigured community links absent rather than inventing them.
- Migrate internal package namespaces and tool names in tested stages.
- Preserve the repository's required upstream copyright and third-party notices.
