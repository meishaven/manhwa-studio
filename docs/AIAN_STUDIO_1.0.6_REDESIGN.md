# AiAN Studio 1.0.6 — Full Product Redesign and Independence

**Status:** Approved direction / implementation specification  
**Target:** AiAN Studio 1.0.6  
**Scope:** Full desktop UI/UX redesign plus removal/replacement of inherited the former upstream product product identity and surfaces.

## Product reset
Version 1.0.5 is the feature foundation. Version 1.0.6 is not another round of small polish changes. It is a deliberate redesign of the product experience and a separation of AiAN Studio's identity from the the former upstream product fork it grew out of.

The user has explicitly asked for a completely unique product. A future custom domain will be configured by the user; no domain should be invented or published in advance.

## Core experience

### 1. Library-first home
The app opens to the user's work, not a dense settings dashboard.

- Recent projects and recently opened chapters.
- Series/library browsing with cover, title, source, connection status and meaningful chapter counts.
- Local project import and Supabase library connection in clear, separate actions.
- Search, sorting, filters and compact/list display modes.
- Empty, loading, offline, disconnected and partial-data states that explain what the user can do next.
- Do not claim a chapter is empty when its page count is unknown or still loading.

### 2. Dedicated chapter production workspace
Opening a chapter enters a focused editor.

- **Center:** page canvas with fit-width/fit-page, zoom, pan, page navigation and a clear current-page indicator.
- **Left rail:** page thumbnails/filmstrip, chapter navigation and page status.
- **Right inspector:** contextual region, OCR, translation, cleanup, typography and export controls. It should show only relevant options for the current selection/task.
- **Top bar:** breadcrumb, chapter title, save/sync state, undo/redo and a small number of primary actions.
- Panels must resize and collapse, with preferences remembered. Do not allow important controls to overlap the canvas.
- Dialogs should be movable only where needed, bounded within the app window, and fully operable from the keyboard.

### 3. Manhwa-native reading and editing
- Support long vertical chapters and page collections without treating both as identical layouts.
- Make page boundaries, reading order, bubble/region selection and source image context obvious.
- Allow users to select a bubble/region and see source Korean, OCR output, English translation and typesetting preview together.
- Preserve original text and region geometry until the user explicitly applies a change.
- Show a clear distinction between detected, recognized, translated, cleaned and rendered states.
- Keep manual review first-class; automatic processing must be controllable, resumable and safe to cancel.

### 4. AIO workflow
- Present Detect → OCR → Translate → Segment → Clean → Typeset/Render as a connected sequence.
- Each stage has its own model/provider, status, progress, retry and diagnostic detail.
- Users can run the complete workflow or individual stages.
- Make local/cloud providers and fallback order clear without burying important controls.
- Restore recent model selections, fallback chains and stage settings.
- Report actual errors with actionable next steps. Never label a stage successful when it only completed a preflight check.

### 5. Settings and model management
- Organize settings by task: General, Workspace, Models, Translation, OCR, Cleanup, Fonts, Supabase/Library, Cloud & Budget, Shortcuts and Advanced.
- Explain local versus cloud execution, model size, approximate memory needs and detected hardware fit.
- Preserve all current model options; recommendations must not silently remove or change a user's selection.
- Cloud endpoint and spending controls remain optional and clearly disclose that user-entered price estimates are not provider billing records.

## Design system
Build an original AiAN component and token system instead of inheriting KOMA-specific visual patterns.

- Calm production-tool aesthetic with graphite surfaces, restrained jade/copper accents and high-contrast text.
- Consistent spacing, type scale, radii, borders, density, focus rings and semantic states.
- No custom cursor, excessive glass blur, constant glow or decorative motion that competes with artwork.
- Support dark and light themes, system theme, Windows scaling and reduced motion.
- Use accessible controls, labels, tooltips, shortcuts and clear focus order.
- Use one shared component implementation where possible; avoid maintaining visually divergent duplicate theme implementations.

## Performance and reliability guardrails
- Treat older Windows PCs as a first-class target.
- Keep canvas rendering and page lists responsive with virtualization, lazy loading, thumbnail decoding and bounded caches.
- Avoid rendering full-resolution assets for every page at once.
- Avoid expensive layout effects and state updates on every pointer movement.
- Keep OCR, inpainting and other heavy work out of the renderer's main interaction loop.
- Prefer lightweight transitions; disable nonessential animation under reduced motion.
- Test long chapters, high-resolution images, 8 GB RAM profiles, CPU-only mode and no-cloud operation.
- Keep Supabase operations explicit, resilient to partial data and non-destructive.

## KOMA independence workstream
The current repository audit found inherited KOMA identity across source code, docs and website. Remove/replace it in coordinated passes:

1. **Public identity:** replace old KOMA references in readmes, product descriptions, landing page, metadata, SEO copy, badges, social links, support links and screenshots.
2. **Visual/product surfaces:** replace KOMA-branded topbars, mascots, cat animation assets, modal styles, theme labels, icons and copy with original AiAN components.
3. **Website:** rebuild the landing site around AiAN, not by swapping text in the KOMA site. Use an environment-configurable base URL. Until a domain is provided, link only to the project repository and releases.
4. **Repository tooling:** retire or rebrand KOMA-specific scripts/tools after confirming their use. Replace KOMA release-host, deployment, updater and environment assumptions with AiAN-owned configuration.
5. **Internal namespaces:** move the workspace package namespace, imports, IPC names and CSS selectors to AiAN names in tested migration steps. Avoid mass renames without import-graph, lockfile, bundle and runtime verification.
6. **Legacy data paths:** preserve existing model cache, app profile, Supabase keys, user settings and deep links until migration support exists. Compatibility names can remain internally during transition; they must not be presented as KOMA product features.
7. **Assets and provenance:** remove assets that are recognizably KOMA-specific. Verify ownership and licenses for any retained illustrations, fonts, screenshots and vendor assets. Replace promotional media with real AiAN captures.

### Legal boundary
Do not delete the original MIT copyright notice or third-party license files required for retained upstream material. This is not a request to erase authorship or misrepresent the source history. The goal is a distinct AiAN product identity and original design, while retaining lawful attribution for code/assets that remain.

## Implementation sequence
- **Phase A — Audit and guardrails:** inventory KOMA references, asset provenance, external URLs, package namespaces, user-data paths and feature dependencies. Add a CI check that blocks new KOMA branding in user-facing files while allowlisting required legal notices and compatibility migrations.
- **Phase B — Design foundation:** define AiAN tokens, primitives, layout shell, typography, interaction states and accessible responsive rules. Remove the custom cursor.
- **Phase C — Library and chapter flow:** implement Library-first home, dedicated chapter workspace, reader/canvas, resizable panels and contextual inspector.
- **Phase D — Workflow surfaces:** redesign AIO, OCR/translation review, cleanup, typesetting and export without removing capability.
- **Phase E — Settings and continuity:** reorganize models, providers, hardware fit, Supabase, backups and app preferences; verify existing user data survives.
- **Phase F — Website and repository presentation:** rebuild the landing site, docs, assets and GitHub presentation; configure no public domain until supplied.
- **Phase G — Verification:** run unit/integration/accessibility/performance checks, then build and smoke-test the Windows installer and migration from 1.0.5.

## Acceptance checklist
- [ ] Library-first startup and clear recent-project entry points.
- [ ] Focused, usable chapter workspace with resizable/collapsible panels.
- [ ] Page canvas remains the visual priority; no panel/dialog overlap.
- [ ] Bubble review shows original, OCR, translation and render context together.
- [ ] AIO/manual workflows, local/cloud models and failover remain functional.
- [ ] Supabase library and existing stored data work without schema/key changes.
- [ ] Current fonts, exports, chapter utilities and settings are preserved.
- [ ] Dark/light themes, keyboard navigation, focus visibility and reduced motion are verified.
- [ ] Older-PC performance guardrails pass with long chapters and CPU-only profiles.
- [ ] No KOMA branding, site URLs, community links, assets or promotional material remain in public AiAN surfaces.
- [ ] Required MIT/third-party notices remain intact.
- [ ] 1.0.5 → 1.0.6 user-data migration and Windows installer smoke tests pass.
