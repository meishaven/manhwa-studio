# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.5] - 2026-11-30

### Added

- OCR, model memory, workspace and cloud controls.

## [1.0.3] - 2026-11-28

### Added

- Optional Korean Handwriting OCR v1.2, a CPU-capable PP-OCRv5 ONNX recognizer with its matching extended Korean dictionary. It remains optional and does not change Korean Auto's default model.
- One-click offline Lettering Font Pack with Comic Neue, Patrick Hand, Kalam, Caveat, Bangers and Short Stack. Fonts are stored app-locally and downloaded only when requested.

### Fixed

- PaddleOCR-VL 1.5 dependency compatibility by requiring Transformers 5.x.
- Discord idle Rich Presence now displays “Deep Diving”.

### Notes

- Korean handwriting OCR is experimental for manhwa bubbles; its upstream benchmark covers handwriting and forms, not comic lettering.
- Existing OCR model choices and the Korean Auto default remain unchanged.

## [1.0.2] - 2026-11-28

### Added

- Korean PP-OCRv5 Mobile is available as an optional, lightweight ONNX OCR model with CPU inference.
- Manual OCR region selections always run fresh recognition instead of reusing stale automatic OCR cache entries.
- The floating Render Preview toolbar has a wider, easier-to-grab drag strip and keeps its saved position.

### Fixed

- Punctuation-only OCR results such as `...` are treated as failed recognition rather than valid dialogue; fallback recognition can retry and recover text.
- Korean Auto OCR now prefers the dedicated Korean recognizer while retaining existing fallback engines.

### Changed

- Configure AiAN Studio Discord Rich Presence with the supplied application ID.
- Align root, Electron, Tauri and native package version metadata at 1.0.2.
