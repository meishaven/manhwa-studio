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
- Collapsed PC Specs panel is reduced to a 24px icon-only disclosure control; the title, details, card padding and refresh action are hidden until expanded.
- Adult-content fidelity preference is opt-in, persisted with translation settings, exposed in both AIO and manual text-translation controls, forwarded to prompt-capable cloud LLM and GGUF requests, and included in persistent translation-memory identity. Fixed machine-translation engines such as DeepL, NLLB and OPUS-MT cannot follow prompt instructions and are explicitly excluded.
- Batch concurrency is capped from available RAM: under 1.5 GB available -> one page worker; under 3 GB -> at most two; otherwise existing caps apply.
- DeepL API appears in the translation provider area with masked key entry, save, a real Korean-to-English connection test and an explicit Use DeepL action; it remains a translation service rather than a downloadable local model. The provider catalog's retired GitHub Models integration has been removed.
- Translation Rescue adds a selected-bubble alternate-model retry using existing OCR text.
- Model Vault card diagnostics invoke the selected translation model with a fresh sample or the selected OCR model against the active page.
- Hunyuan MT 7B uses its vendor's user-only translation prompt and sampling settings, processes one bubble per request without block markup, and receives adult-fidelity instructions only when enabled. This corrects the integration format but does not make the 7B model suitable for the target 8 GB CPU-only PC.

## Still requiring investigation / validation

- PaddleOCR-VL 1.5 now uses the native Transformers model/config/processor path (minimum Transformers 5.2.0) instead of executing the repository's custom remote config. This avoids the custom `PaddleOCRVisionConfig` path implicated in the missing `rope_parameters` error. A compatibility guard passes `use_kernels` only on Transformers 5.25+ and keeps it disabled on CPU. Loader-selection and version-gating regression tests were added. **Still not marked runtime-fixed:** a real model-load/OCR test on compatible accelerator hardware is outstanding; this 0.9B model remains unsuitable for the target 8 GB CPU-only PC.
- Validate Korean PP-OCRv5 Mobile ONNX installation, automatic selection and recognition on actual Korean manhwa bubbles.
- Verify low-memory behavior on the reported i5-4570 / 8 GB RAM / CPU-only machine; never recommend the 7B VLM or translation models as comfortable fits on that hardware.
- Review free-cloud API catalog entries and quotas against current provider terms before adding or labeling more providers. Free, trial, and paid access must remain distinct; provider quotas may change without an app update.
- Finish UI/diagnostic edge-case tests and CI validation.

## Acceptance gates

1. Interface lint, type-check, tests and production build pass.
2. Backend formatting, static checks and tests pass.
3. Adult fidelity mode is proven off by default and only changes prompt-capable engines.
4. DeepL saves, tests and becomes selectable without appearing as an installable local model.
5. Translation Rescue changes only the selected bubble and does not rerun detection/OCR.
6. Model diagnostics surface real errors and release archive-backed page buffers even when tests fail.
7. Low-memory concurrency respects configured caps and available RAM.
8. PaddleOCR-VL 1.5 uses the native Transformers implementation and has loader/version-gating regression tests; a real model-load/OCR test on compatible accelerator hardware must still confirm the `rope_parameters` failure is resolved. Korean PP-OCRv5 Mobile passes a real recognition test.
9. Hunyuan prompt construction, sampling settings, one-bubble isolation and adult-fidelity instruction are covered by automated unit tests; real speed and translation-quality benchmarks remain hardware-dependent.
10. Windows x64 installer exists, artifact upload succeeds, and silent-install/shortcut smoke test passes on this exact commit before any release is considered.

No merge or release is part of this draft.
