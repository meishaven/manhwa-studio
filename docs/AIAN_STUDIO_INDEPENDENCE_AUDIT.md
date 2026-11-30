# AiAN Studio Independence Audit — 1.0.6

**Audit baseline:** main at 8b73bc32a5a2f6dbc96ae2b4144ca4e526ead9fb  
**Branch:** work/1.0.6-aian-independent-redesign  
**Scope:** repository paths and public/product-facing entry points. This is an inventory, not a claim that every reference has been replaced.

## Executive finding

The repository has an AiAN brand layer, but substantial KOMA Studio identity and site material remains. A recursive tree scan of the current main branch found **145 paths containing “koma”**. The most visible inherited surfaces are:

| Area | Verified findings | 1.0.6 action |
| --- | --- | --- |
| Electron documentation | apps/electron/README.md still presents KŌMA Studio, links to koma-studio.site and the original Discord invite, and displays a CodeRabbit badge for klaus-2/koma-studio | Replaced in the 1.0.6 branch with AiAN documentation |
| Landing site | apps/landing/src/lib/project.ts points to koma-studio.site, chat.koma-studio.site and klaus-2/koma-studio; page title, navbar and footer identify KOMA | Rebuild as an original AiAN site; no custom domain until supplied |
| Main navigation | KomaTopbar files and Koma topbar subcomponents are present under packages/interface/src/pages | Replace with an original AiAN navigation shell as part of the redesign |
| Mascot and animation | KomaMascotBadgeNoir, koma-cat frames, generation script and NekoLogo.css remain | Remove KOMA mascot/animation surfaces and replace with an original AiAN asset only where it improves the experience |
| Modal styles | packages/ui/src/styles/KomaModals.css contains KOMA-specific selectors and design language | Replace with generic, accessible AiAN dialog primitives and a new token system |
| Product subareas | packages/interface/src/components/koma contains CDN/blogger, guides and resources components | Audit each feature dependency; retain useful capabilities only through AiAN-owned product surfaces |
| Internal tooling | apps/tools/koma-build-tool contains KŌMA names and KOMA_VPS_* configuration | Determine whether it is still used; replace with AiAN release tooling or retire it safely |
| Promotional material | docs/media contains KOMA demo and promo media | Remove from AiAN public documentation; replace with genuine AiAN captures |
| Backend migration naming | apps/auth-server migration 0010_koma_admin_content.sql | Preserve migration history; do not rename a deployed migration or alter existing database state |
| Workspace package IDs | Several packages use @koma/* names | Rename only as a coordinated import/lockfile/build migration; no blind mass replacement |
| Legacy runtime identifiers | Some data/cache/profile names may predate the rebrand | Preserve until a tested compatibility migration exists |

## Verified public-site contamination

The current landing-site project constants contain the following former destinations:
- https://koma-studio.site
- https://chat.koma-studio.site
- https://discord.gg/tzaV2efD4e
- https://github.com/klaus-2/koma-studio

The landing page metadata and rendered navigation/footer also display KOMA Studio. These are not acceptable AiAN destinations. The user has not supplied a custom domain or new community invite, so the replacement site must not invent either.

## Legal and provenance constraints

The root LICENSE on the audit baseline is the MIT license and names the upstream copyright holder. Its text expressly requires that the copyright and permission notice be included in copies or substantial portions of the software. The repository also contains third-party licenses and notices, including vendored model/code notices.

Therefore:
- Keep the existing license and required third-party notices while upstream-derived code/assets remain.
- Do not falsely claim that all current source was authored from scratch by AiAN.
- Replace product identity, UI surfaces, site copy and assets with original AiAN work.
- For a genuinely clean-room source replacement, record provenance and have the license/ownership position reviewed before removing upstream notices.

## What this audit does not authorize

- Do not delete database migrations that may already have run.
- Do not rename user-data directories, model cache roots, localStorage keys, Supabase keys, IPC channels or deep-link schemes without compatibility code and migration tests.
- Do not delete functional tools merely because a path contains “koma”; establish whether the feature is used and whether it can be replaced first.
- Do not overwrite or redistribute any asset with unclear rights. Replace it with newly created AiAN artwork/screenshots instead.

## Completion gates

- [ ] Scan tracked source, metadata, docs, assets and website output for old KOMA brand names and external destinations.
- [ ] Add a CI branding audit with documented allowlists for required legal attribution and compatibility identifiers.
- [ ] Replace the desktop navigation, mascot/ornamentation, modal and theme surfaces with original AiAN design.
- [ ] Rebuild the website and GitHub presentation; no former KOMA URLs or content.
- [ ] Replace/retire old maintainer tools and deployment endpoints with verified AiAN-owned tooling.
- [ ] Complete internal namespace migrations with tests, not search-and-replace only.
- [ ] Preserve the current user's local work, model caches, fonts and Supabase configuration across upgrades.
- [ ] Pass lint, typecheck, unit/integration, accessibility, performance, Windows build and installer migration smoke tests.
