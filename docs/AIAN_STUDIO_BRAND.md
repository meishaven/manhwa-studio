# AiAN Studio — Brand and Product Identity

## Product identity
**AiAN Studio** is an distinctive, manhwa-first desktop production workspace. It helps creators take a chapter from source pages to a reviewed, cleaned, translated and typeset release without losing control of the artwork or text.

- Primary content: **manhwa and vertical webtoons**.
- Initial translation direction: Korean → English.
- Product character: precise, calm, creative, dependable and local-first.
- AiAN Studio must have its own visual language, product voice, documentation, release process, website and community links.

## Independence rule
the former upstream product must not appear as the current product identity, destination, support channel, website, community or design reference in any user-facing AiAN surface. Remove inherited KOMA logos, mascots, product names, URLs, screenshots, promotional media, badges, descriptions, labels and copy.

This is a product and interface replacement, not a cosmetic global search-and-replace. Where inherited code implements useful capabilities, replace or refactor the surface into an AiAN-owned design and keep the capability working. Do not retain distinctive KOMA visual motifs or mascots.

## Visual direction for the 1.0.6 reset
Create a purpose-built creative production environment rather than a generic AI dashboard or a clone of another scanlation app.

- Use a restrained dark graphite foundation, readable neutral surfaces, and a small set of purposeful accents.
- Suggested starting palette: ink #111518, raised surface #1B2225, border #303A3D, warm text #F1F0E9, muted text #A4B0AE, jade #66C6A7, copper #D99A67, and soft rose #D77B82 for destructive or error states.
- Avoid neon gradients, pervasive glass blur, ornamental glow, and constant motion.
- Use typography with clear hierarchy and comfortable reading at Windows 100%, 125% and 150% scaling.
- Build a reusable AiAN design system with named tokens, documented components, semantic colors, focus states and density variants.
- Keep a high-quality light theme as a considered alternative; do not make it a separate visual system.

The palette is a proposed starting point for implementation, not a claim that the final colors have been approved.

## Product layout decision
The default navigation should be **library-first**:

1. Opening AiAN Studio lands on Library / Home, showing recent projects, series, chapters, import actions and connection status.
2. Opening a chapter enters a dedicated production workspace designed around the page/canvas.
3. The chapter workspace uses a compact left navigation/filmstrip, a central page canvas, and a resizable contextual inspector. Panels can be collapsed, reordered where useful, and restored.
4. The reader and editor share chapter context. Users should not have to navigate through unrelated dashboard pages to move from OCR to translation, cleanup and typesetting.
5. The AIO pipeline is an understandable workflow attached to the chapter, not a wall of unrelated settings.

## Interaction and performance standards
- Remove the laggy custom-cursor treatment. Use the operating-system pointer and clear native-feeling hover/focus states.
- Support keyboard operation, visible focus, useful shortcuts, screen-reader labels and reduced motion.
- Make dialogs movable only where movement is useful; constrain them to the window and provide keyboard-accessible alternatives.
- Use resizable/collapsible panels with persistent preferences and sensible defaults.
- Avoid layout shifts, overlapping controls and dialogs that cover the page being edited.
- Virtualize long chapter, page, series and history lists. Lazy-load thumbnails and full-resolution page images. Decode only visible/needed pages.
- Avoid expensive always-on blur, large animated backgrounds and excessive re-rendering. Heavy OCR/inpainting stays in workers or the Python sidecar; keep UI interactions responsive.
- Provide conservative hardware-aware defaults for older PCs, while leaving advanced options available.

## Data and compatibility rules
- Preserve local projects, model downloads, user preferences, custom fonts, OCR/translation settings, and Supabase connection configuration.
- Preserve Supabase table and storage contracts unless a separate migration is designed, documented and explicitly tested.
- Do not silently change existing localStorage keys, application data folders, IPC contracts, deep-link schemes or updater channels.
- Migrate internal identifiers in deliberate steps with compatibility reads and tests. Namespace cleanup must not strand existing user data.
- Keep local models usable without requiring cloud providers. Keep cloud services optional and clearly identified.

## Brand assets and web presence
- Use the AiAN master mark in docs/branding as the source for app, installer, browser and social assets; verify every generated size.
- Remove old KOMA promotional/demo media and replace it with genuine AiAN screenshots captured from the redesigned app.
- The landing site must be original AiAN content and must not reuse KOMA page composition, text, SEO pages, logos or navigation.
- Do not invent a public domain. Keep the site URL configurable through environment configuration until the user supplies a domain.
- Use only AiAN-owned GitHub links and support destinations. Leave Discord/chat links unset until the user provides or approves replacements.

## License and attribution boundary
The repository's existing MIT license includes a required upstream copyright notice. Preserve that notice and any applicable third-party license/NOTICE files for code or assets still used. Do not remove legal attribution to make the repository look independent. Instead, replace inherited product branding, replace or rewrite inherited surfaces, and maintain a transparent third-party notice inventory. A later legal review should distinguish original AiAN-authored work from upstream-derived work before any license or ownership claim changes.

## Definition of done
The redesign is not complete because the app says AiAN Studio. It is complete only when:
- The desktop app, landing site, GitHub README, docs, installers, icons, menus, dialogs and release notes present one coherent AiAN identity.
- No KOMA-branded public website, Discord invite, badges, screenshots, mascots or visible interface names remain.
- Useful features from the current application still work, including AIO, local models, fonts, chapter tools, export and Supabase library access.
- The new library-first flow and chapter workspace are usable at 1366×768 and common Windows scaling settings.
- Keyboard, focus, reduced-motion and contrast checks pass.
- Performance tests cover long chapters, large images and lower-memory hardware.
- Unit, integration, build, installer and smoke tests pass before the 1.0.6 installer is offered.
