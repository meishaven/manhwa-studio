# AiAN Studio 1.0.6.1 — Stability & Control

Status: draft implementation. This branch is based on `main` (the 1.0.5 UI line), not the rejected 1.0.6 redesign branch.

## Goals

- Restore the familiar 1.0.5 workspace while retaining AiAN Studio identity.
- Improve Model Vault density and hardware guidance.
- Make local execution safer on RAM-constrained, CPU-only computers.
- Make cloud translation services discoverable and testable alongside prompt-based providers.
- Add an opt-in adult-content fidelity instruction for prompt-capable text translators.
- Let users retry a selected bubble through another translator without rerunning OCR.
- Provide real model diagnostics, not install-state-only green checks.
- Resolve PaddleOCR-VL 1.5 loader compatibility and keep lightweight Korean OCR as the recommended path on low-memory PCs.

## Implemented in this draft

- Branch is based on `main`, so PR #24's Library-first home, topbar and new palette are not included.
- Collapsed PC Specs panel uses a compact one-row header.
- Adult-content fidelity preference is opt-in, persisted with translation settings, forwarded to cloud LLM and GGUF prompts, and included in persistent translation-memory identity. Fixed machine-translation APIs such as DeepL are explicitly excluded from prompt controls.
- Batch concurrency is capped from available RAM: under 1.5 GB available -> one page worker; under 3 GB -> at most two; otherwise existing caps apply.
- DeepL API now appears in the translation provider area with masked key entry, save, a real Korean-to-English connection test and an explicit Use DeepL action.
- Translation Rescue adds a selected-bubble alternate-model retry using existing OCR text.
- Model Vault card diagnostics invoke the selected translation model with a fresh sample or the selected OCR model against the active page.

## Still requiring investigation / validation

- PaddleOCR-VL 1.5 update path is now implemented: the OCR source is pinned to verified Hugging Face revision `1e5216083435c7851caad5d691ef55aab81b5949`; the generated manifest uses the same revision; and only this model's registry version is raised to `1.1.1` so existing installations see an update. The remote-code file's verified SHA-256 is `4b2f0c894be95b48fa6dcf18745b8307efe1290725a258f65c6c8b503b69c060` (110,957 bytes), matching the checked-in manifest. The model weights remain SHA-identical at 1,917,255,968 bytes, so the updater should need to refresh only the remote-code file. **Still not marked runtime-fixed:** a real load/OCR test on a compatible GPU environment is outstanding.
- Validate Korean PP-OCRv5 Mobile ONNX installation, automatic selection and recognition on actual Korean manhwa bubbles.
- Verify low-memory behavior on the reported i5-4570 / 8 GB RAM / CPU-only machine; never recommend the 7B VLM or translation models as comfortable fits on that hardware.
- Review free-cloud API catalog entries and quotas against current provider terms before adding or labeling more providers.
- Finish UI/diagnostic edge-case tests and CI validation.

## Acceptance gates

1. Interface lint, type-check, tests and production build pass.
2. Backend formatting, static checks and tests pass.
3. Adult fidelity mode is proven off by default and only changes prompt-capable engines.
4. DeepL saves, tests and becomes selectable without appearing as an installable local model.
5. Translation Rescue changes only the selected bubble and does not rerun detection/OCR.
6. Model diagnostics surface real errors and release archive-backed page buffers even when tests fail.
7. Low-memory concurrency respects configured caps and available RAM.
8. PaddleOCR-VL 1.5's version bump exposes the pinned remote-code refresh to existing installs without changing the model weights; then a real model-load/OCR test proves whether the `rope_parameters` failure is resolved. Korean PP-OCRv5 Mobile passes a real recognition test.
9. Windows x64 installer exists, artifact upload succeeds, and silent-install/shortcut smoke test passes on this exact commit before any release is considered.

No merge or release is part of this draft.
