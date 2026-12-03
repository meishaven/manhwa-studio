"""Storage and lazy download helpers for YuzuMarker FontDetection.

The optional checkpoint is downloaded to the user's managed model directory
only when they request source-lettering matching. It is not packed into the
Windows installer, keeping the base app smaller.
"""
from __future__ import annotations

import json
from pathlib import Path
from typing import Final

from core.hf_download import ensure_files_from_hf
from core.models_store import resolve_model_dir


_FONT_STYLE_MODEL_ID: Final = "yuzumarker_font_style"
_FONT_STYLE_REPO: Final = "fffonion/yuzumarker-font-detection"
# Immutable Hub commit that contains both the SafeTensors checkpoint and the
# extended label table used by AiAN's 6,150-class output head.
_FONT_STYLE_REVISION: Final = "7484242bb840f39e27f10df8ade1f8a9a8fa8f53"
_FONT_STYLE_FILES: Final = (
    "yuzumarker-font-detection.safetensors",
    "font-labels-ex.json",
)
_MODEL_FILE: Final = _FONT_STYLE_FILES[0]
_LABELS_FILE: Final = _FONT_STYLE_FILES[1]
_BUNDLED_WEIGHTS_DIR: Final = Path(__file__).resolve().parent / "weights"


def resolve_font_style_weights_dir() -> Path:
    """Prefer a complete user-managed download, then packaged fallback data."""
    model_dir = resolve_model_dir(_FONT_STYLE_MODEL_ID)
    if model_dir is not None and all((model_dir / name).is_file() for name in _FONT_STYLE_FILES):
        return model_dir
    return _BUNDLED_WEIGHTS_DIR


def font_style_runtime_ready() -> bool:
    """True only when model weights and their matching label table exist."""
    model_dirs = [_BUNDLED_WEIGHTS_DIR]
    managed_dir = resolve_model_dir(_FONT_STYLE_MODEL_ID)
    if managed_dir is not None:
        model_dirs.insert(0, managed_dir)

    return any(
        any((model_dir / name).is_file() for name in (
            "yuzumarker-font-detection.onnx",
            _MODEL_FILE,
        ))
        and (model_dir / _LABELS_FILE).is_file()
        for model_dir in model_dirs
    )


def ensure_font_style_model_installed() -> dict[str, object]:
    """Download and verify the pinned checkpoint and labels into user storage."""
    model_dir = resolve_model_dir(_FONT_STYLE_MODEL_ID)
    if model_dir is None:
        raise RuntimeError(
            "The local model directory is not configured; cannot install the font-style matcher."
        )

    files = ensure_files_from_hf(
        repo=_FONT_STYLE_REPO,
        files=list(_FONT_STYLE_FILES),
        target_dir=model_dir,
        revision=_FONT_STYLE_REVISION,
    )
    manifest = {
        "modelId": _FONT_STYLE_MODEL_ID,
        "status": "installed",
        "repo": _FONT_STYLE_REPO,
        "revision": _FONT_STYLE_REVISION,
        "files": [
            {
                "path": str(item["target"]),
                "sha256": str(item["sha256"]),
            }
            for item in files
        ],
    }
    manifest_path = model_dir / "manifest.json"
    temp_path = manifest_path.with_suffix(".json.tmp")
    temp_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    temp_path.replace(manifest_path)

    if not font_style_runtime_ready():
        raise RuntimeError("The downloaded font-style model is incomplete.")
    return {
        "modelId": _FONT_STYLE_MODEL_ID,
        "directory": str(model_dir),
        "files": files,
        "repo": _FONT_STYLE_REPO,
        "revision": _FONT_STYLE_REVISION,
    }


__all__ = [
    "ensure_font_style_model_installed",
    "font_style_runtime_ready",
    "resolve_font_style_weights_dir",
]
