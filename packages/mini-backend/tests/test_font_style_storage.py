from __future__ import annotations

import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi import HTTPException
from PIL import Image

from models.detection.font_style import storage
from routers import font_style as font_style_router


class FontStyleStorageTests(unittest.TestCase):
    def test_source_checkpoint_is_pinned_and_optional(self) -> None:
        self.assertRegex(storage._FONT_STYLE_REVISION, r"^[0-9a-f]{40}$")
        self.assertEqual(
            storage._FONT_STYLE_FILES,
            ("yuzumarker-font-detection.safetensors", "font-labels-ex.json"),
        )
        self.assertEqual(storage._FONT_STYLE_MODEL_ID, "yuzumarker_font_style")

    def test_installer_downloads_only_the_declared_checkpoint_files(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            model_dir = Path(temporary) / "yuzumarker_font_style"
            model_dir.mkdir()
            downloaded = [
                {"target": name, "sha256": "a" * 64, "downloaded": True}
                for name in storage._FONT_STYLE_FILES
            ]
            with (
                patch.object(storage, "resolve_model_dir", return_value=model_dir),
                patch.object(storage, "ensure_files_from_hf", return_value=downloaded) as ensure,
                patch.object(storage, "font_style_runtime_ready", return_value=True),
            ):
                result = storage.ensure_font_style_model_installed()

            ensure.assert_called_once_with(
                repo=storage._FONT_STYLE_REPO,
                files=list(storage._FONT_STYLE_FILES),
                target_dir=model_dir,
                revision=storage._FONT_STYLE_REVISION,
            )
            self.assertEqual(result["modelId"], storage._FONT_STYLE_MODEL_ID)
            self.assertTrue((model_dir / "manifest.json").is_file())


class FontStyleInferenceBatchTests(unittest.TestCase):
    def test_cpu_inference_uses_batches_of_four(self) -> None:
        class RecordingDetector:
            def __init__(self) -> None:
                self.batch_sizes: list[int] = []

            def detect(self, images, *, original_widths, top_k):  # noqa: ANN001
                self.batch_sizes.append(len(images))
                self.assert_widths = len(original_widths)
                return [f"prediction-{i}" for i in range(len(images))]

        detector = RecordingDetector()
        crops = [Image.new("RGB", (16, 16), "white") for _ in range(9)]
        with patch.object(font_style_router, "_get_detector", return_value=detector):
            result = font_style_router._detect_blocking(
                crops,
                original_widths=[800] * len(crops),
                top_k=1,
            )

        self.assertEqual(detector.batch_sizes, [1] * 9)
        self.assertEqual(len(result), 9)

    def test_cpu_matcher_requires_at_least_one_and_a_half_gb_free_ram(self) -> None:
        with patch.object(font_style_router, "build_device_payload", return_value={"ram_available_gb": 1.49}):
            with self.assertRaises(HTTPException) as context:
                font_style_router._require_style_model_memory_headroom()
        self.assertIn("at least 1.5 GB", context.exception.detail)
        self.assertIn("no model download or inference was started", context.exception.detail)

    def test_cpu_matcher_allows_sufficient_free_ram(self) -> None:
        with patch.object(font_style_router, "build_device_payload", return_value={"ram_available_gb": 2.0}):
            self.assertEqual(font_style_router._require_style_model_memory_headroom(), 2.0)

    def test_cpu_matcher_fails_closed_when_ram_cannot_be_measured(self) -> None:
        with patch.object(font_style_router, "build_device_payload", return_value={"ram_available_gb": None}):
            with self.assertRaises(HTTPException) as context:
                font_style_router._require_style_model_memory_headroom()
        self.assertIn("Could not determine free system RAM", context.exception.detail)


if __name__ == "__main__":
    unittest.main()
