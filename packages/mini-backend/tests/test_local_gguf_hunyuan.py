from __future__ import annotations

import sys
import tempfile
from pathlib import Path
import unittest

MINI_BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(MINI_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(MINI_BACKEND_DIR))

from models.translation.base_translator import TranslationInputRegion, TranslationRequest
from models.translation.local_gguf import GGUFLocalTranslator


class _RecordingChatModel:
    def __init__(self) -> None:
        self.calls: list[dict[str, object]] = []

    def create_chat_completion(self, **kwargs: object) -> dict[str, object]:
        self.calls.append(kwargs)
        return {
            "choices": [
                {"message": {"content": f"translated-{len(self.calls)}"}}
            ]
        }


class HunyuanGgufTranslatorTests(unittest.TestCase):
    def test_hunyuan_uses_vendor_prompt_sampler_and_one_bubble_per_call(self) -> None:
        with tempfile.TemporaryDirectory() as model_dir:
            translator = GGUFLocalTranslator("hunyuan_7b_mt_v1_0", model_dir=model_dir)
            model = _RecordingChatModel()
            translator._llm = model  # type: ignore[assignment]

            request = TranslationRequest(
                regions=(
                    TranslationInputRegion(id="bubble-1", text="안녕하세요."),
                    TranslationInputRegion(id="bubble-2", text="어디 가는 거야?"),
                ),
                source_language="ko",
                target_language="en",
            )

            results = translator._infer(request)

        self.assertEqual(
            [result.translated_text for result in results],
            ["translated-1", "translated-2"],
        )
        self.assertEqual([result.id for result in results], ["bubble-1", "bubble-2"])
        self.assertEqual(len(model.calls), 2)

        for call, source_text in zip(model.calls, ("안녕하세요.", "어디 가는 거야?"), strict=True):
            messages = call["messages"]
            self.assertEqual(len(messages), 1)
            self.assertEqual(messages[0]["role"], "user")
            self.assertIn(
                "Translate the following segment into English, without additional explanation.",
                messages[0]["content"],
            )
            self.assertTrue(messages[0]["content"].endswith(source_text))
            self.assertEqual(call["temperature"], 0.7)
            self.assertEqual(call["top_p"], 0.6)
            self.assertEqual(call["top_k"], 20)
            self.assertEqual(call["repeat_penalty"], 1.05)
            self.assertEqual(call["max_tokens"], 512)

    def test_hunyuan_adult_fidelity_is_explicit_only_when_enabled(self) -> None:
        with tempfile.TemporaryDirectory() as model_dir:
            translator = GGUFLocalTranslator("hunyuan_7b_mt_v1_0", model_dir=model_dir)
            model = _RecordingChatModel()
            translator._llm = model  # type: ignore[assignment]

            request = TranslationRequest(
                regions=(TranslationInputRegion(id="bubble-1", text="원문 대사"),),
                source_language="ko",
                target_language="en",
                adult_content_fidelity=True,
            )

            translator._infer(request)

        prompt = model.calls[0]["messages"][0]["content"]
        self.assertIn("Preserve explicit adult language faithfully", prompt)
        self.assertIn("Do not censor, euphemize, soften, omit, or invent detail.", prompt)


if __name__ == "__main__":
    unittest.main()
