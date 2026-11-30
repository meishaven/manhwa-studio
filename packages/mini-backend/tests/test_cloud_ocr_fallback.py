from __future__ import annotations

import asyncio
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

import httpx
from PIL import Image

MINI_BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(MINI_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(MINI_BACKEND_DIR))

from services import cloud_ocr  # noqa: E402


def _http_status_error(status: int) -> httpx.HTTPStatusError:
    request = httpx.Request("POST", "https://provider.example/v1/chat/completions")
    response = httpx.Response(status, request=request, json={"error": "provider unavailable"})
    return httpx.HTTPStatusError("provider request failed", request=request, response=response)


class CloudOcrFallbackTests(unittest.TestCase):
    def test_retryable_primary_failure_uses_configured_cloud_backup(self) -> None:
        calls: list[tuple[str, dict[str, object] | None]] = []
        custom_profile = {
            "api_base": "https://custom.example/v1",
            "model": "custom-vision",
            "api_key": "secret",
        }

        async def fake_recognize(**kwargs: object):
            key = str(kwargs["model_key"])
            custom = kwargs.get("custom_llm")
            calls.append((key, custom if isinstance(custom, dict) else None))
            if key == "custom_ocr:profile-1":
                raise _http_status_error(429)
            return key, [{
                "id": "region-1",
                "bbox": [0, 0, 20, 20],
                "text": "hello",
                "score": 1.0,
                "source": "model",
                "detector_model_key": "det",
                "ocr_model_key": key,
            }]

        with (
            patch.object(cloud_ocr, "_recognize_text_regions_with_model", side_effect=fake_recognize),
            patch.object(
                cloud_ocr,
                "list_cloud_ocr_models",
                return_value=[{"key": "gpt_4_1_mini_ocr", "available": True}],
            ),
        ):
            result = asyncio.run(
                cloud_ocr.recognize_text_regions(
                    image=Image.new("RGB", (20, 20), "white"),
                    model_key="custom_ocr:profile-1",
                    language="ko",
                    regions=[{"id": "region-1", "bbox": [0, 0, 20, 20]}],
                    llm_settings={"ocr_fallback_chain": ["gpt_4_1_mini_ocr"]},
                    custom_llm=custom_profile,
                )
            )

        self.assertEqual(result[0], "gpt_4_1_mini_ocr")
        self.assertEqual([item[0] for item in calls], ["custom_ocr:profile-1", "gpt_4_1_mini_ocr"])
        self.assertEqual(calls[0][1], custom_profile)
        self.assertIsNone(calls[1][1])

    def test_authentication_failure_does_not_silently_switch_provider(self) -> None:
        calls: list[str] = []

        async def fake_recognize(**kwargs: object):
            key = str(kwargs["model_key"])
            calls.append(key)
            raise _http_status_error(401)

        with (
            patch.object(cloud_ocr, "_recognize_text_regions_with_model", side_effect=fake_recognize),
            patch.object(
                cloud_ocr,
                "list_cloud_ocr_models",
                return_value=[{"key": "gpt_4_1_mini_ocr", "available": True}],
            ),
        ):
            with self.assertRaises(httpx.HTTPStatusError):
                asyncio.run(
                    cloud_ocr.recognize_text_regions(
                        image=Image.new("RGB", (20, 20), "white"),
                        model_key="custom_ocr:profile-1",
                        language="ko",
                        regions=[{"id": "region-1", "bbox": [0, 0, 20, 20]}],
                        llm_settings={"ocr_fallback_chain": ["gpt_4_1_mini_ocr"]},
                        custom_llm={"api_base": "https://custom.example/v1", "model": "vision"},
                    )
                )

        self.assertEqual(calls, ["custom_ocr:profile-1"])


if __name__ == "__main__":
    unittest.main()
