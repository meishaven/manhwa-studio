from __future__ import annotations

from pathlib import Path
import sys
import unittest

from PIL import Image


MINI_BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(MINI_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(MINI_BACKEND_DIR))

from models.ocr.transformers_vlm.engine import TransformersVlmOcrEngine, VLM_PROFILES
from models.ocr.transformers_vlm.storage import _TRANSFORMERS_VLM_MODEL_SOURCES
from models.manifests import manifest_assets_by_path


class _RecordingProcessor:
    def __init__(self, *, has_chat_template: bool) -> None:
        self.calls: list[dict[str, object]] = []
        self.template_calls: list[object] = []
        self.tokenizer = object()
        self.chat_template: str | None = "template" if has_chat_template else None

    def apply_chat_template(self, conversation, *, tokenize, add_generation_prompt):  # noqa: ANN001
        self.template_calls.append(conversation)
        return "rendered-template"

    def __call__(self, *, images, return_tensors, text=None, padding=None):  # noqa: ANN001
        self.calls.append(
            {
                "text": text,
                "images": images,
                "return_tensors": return_tensors,
                "padding": padding,
            },
        )
        return {"input_ids": [[1, 2, 3]]}


class TransformersVlmEngineTests(unittest.TestCase):
    def test_paddleocr_vl_1_5_uses_native_transformers_loader(self) -> None:
        self.assertFalse(VLM_PROFILES["paddleocr_vl_1_5"].trust_remote_code)

        class RecordingAutoModel:
            kwargs: dict[str, object] = {}

            @classmethod
            def from_pretrained(cls, *_args, **kwargs):  # noqa: ANN002, ANN003
                cls.kwargs = kwargs
                return object()

        transformers = type(
            "FakeTransformers",
            (),
            {
                "__version__": "5.2.0",
                "AutoModelForImageTextToText": RecordingAutoModel,
            },
        )()
        engine = TransformersVlmOcrEngine(
            key="paddleocr_vl_1_5",
            name="PaddleOCR-VL 1.5",
            model_dir=".",
        )

        engine._instantiate_model(transformers, dtype=object(), device="cpu")

        self.assertIs(RecordingAutoModel.kwargs["trust_remote_code"], False)
        self.assertNotIn("use_kernels", RecordingAutoModel.kwargs)

    def test_paddleocr_vl_1_5_disables_hub_kernels_on_cpu_with_new_transformers(self) -> None:
        class RecordingAutoModel:
            kwargs: dict[str, object] = {}

            @classmethod
            def from_pretrained(cls, *_args, **kwargs):  # noqa: ANN002, ANN003
                cls.kwargs = kwargs
                return object()

        transformers = type(
            "FakeTransformers",
            (),
            {
                "__version__": "5.25.0",
                "AutoModelForImageTextToText": RecordingAutoModel,
            },
        )()
        engine = TransformersVlmOcrEngine(
            key="paddleocr_vl_1_5",
            name="PaddleOCR-VL 1.5",
            model_dir=".",
        )

        engine._instantiate_model(transformers, dtype=object(), device="cpu")

        self.assertIs(RecordingAutoModel.kwargs["use_kernels"], False)

    def test_paddleocr_vl_1_5_uses_verified_transformers_compatibility_revision(self) -> None:
        source = _TRANSFORMERS_VLM_MODEL_SOURCES["paddleocr_vl_1_5"]
        self.assertEqual(source.revision, "1e5216083435c7851caad5d691ef55aab81b5949")
        self.assertIn("modeling_paddleocr_vl.py", source.files)
        self.assertIn("model.safetensors", source.files)

        assets = manifest_assets_by_path("paddleocr_vl_1_5")
        code_asset = assets["modeling_paddleocr_vl.py"]
        self.assertEqual(code_asset["size"], 110957)
        self.assertEqual(
            code_asset["sha256"],
            "4b2f0c894be95b48fa6dcf18745b8307efe1290725a258f65c6c8b503b69c060",
        )

    def test_got_ocr2_uses_image_only_inputs_without_prompt_text(self) -> None:
        # GOT-OCR2's processor renders its own prompt: the profile routes it to
        # image-only inputs (text=None), never through the chat template.
        engine = TransformersVlmOcrEngine(
            key="got_ocr2",
            name="GOT OCR2",
            model_dir=".",
        )
        processor = _RecordingProcessor(has_chat_template=True)

        payload = engine._build_inputs(
            processor,
            Image.new("RGB", (12, 12), "white"),
            "OCR this image",
        )

        self.assertEqual(payload["input_ids"], [[1, 2, 3]])
        self.assertEqual(len(processor.calls), 1)
        self.assertIsNone(processor.calls[0]["text"])
        self.assertEqual(processor.template_calls, [])

    def test_cpu_vlm_loading_disables_optional_hub_kernels(self) -> None:
        class RecordingAutoModel:
            kwargs: dict[str, object] = {}

            @classmethod
            def from_pretrained(cls, *_args, **kwargs):  # noqa: ANN002, ANN003
                cls.kwargs = kwargs
                return object()

        transformers = type(
            "FakeTransformers",
            (),
            {"AutoModelForImageTextToText": RecordingAutoModel},
        )()
        engine = TransformersVlmOcrEngine(
            key="got_ocr2",
            name="GOT OCR2",
            model_dir=".",
            use_gpu=False,
        )

        engine._instantiate_model(transformers, dtype=object(), device="cpu")

        self.assertIs(RecordingAutoModel.kwargs["use_kernels"], False)

    def test_generic_engine_uses_chat_template_when_available(self) -> None:
        engine = TransformersVlmOcrEngine(
            key="rolmocr",
            name="RolmOCR",
            model_dir=".",
        )
        processor = _RecordingProcessor(has_chat_template=True)

        engine._build_inputs(
            processor,
            Image.new("RGB", (12, 12), "white"),
            "Read the text",
        )

        self.assertEqual(len(processor.template_calls), 1)
        self.assertEqual(len(processor.calls), 1)
        self.assertEqual(processor.calls[0]["text"], ["rendered-template"])
        self.assertEqual(processor.calls[0]["padding"], True)

    def test_processor_without_chat_template_gets_plain_text_prompt(self) -> None:
        engine = TransformersVlmOcrEngine(
            key="qwen2_5_vl_3b",
            name="Qwen2.5 VL 3B",
            model_dir=".",
        )
        processor = _RecordingProcessor(has_chat_template=False)

        engine._build_inputs(
            processor,
            Image.new("RGB", (12, 12), "white"),
            "Read the text",
        )

        self.assertEqual(processor.template_calls, [])
        self.assertEqual(len(processor.calls), 1)
        self.assertEqual(processor.calls[0]["text"], "Read the text")


if __name__ == "__main__":
    unittest.main()
