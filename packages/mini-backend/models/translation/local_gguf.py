"""Local GGUF translation via llama-cpp-python."""

from __future__ import annotations

import logging
import re
from pathlib import Path
from typing import Protocol, cast

from core.languages import get_language_label
from models.translation.base_translator import (
    TranslationInputRegion,
    TranslationRequest,
    TranslationTextResult,
)
from models.translation.errors import LocalModelError, UnsupportedLanguagePairError
from models.translation.gguf_manifests import (
    GGUFModelConfig,
    load_custom_gguf_configs,
)
from models.translation.json_types import JsonValue
from models.translation.local_base import LocalTranslatorBase

logger = logging.getLogger(__name__)

_JA = frozenset({"ja"})
_EN = frozenset({"en"})
_ZH_CN = frozenset({"zh", "zh-cn"})
_HUNYUAN_LANGUAGES = frozenset(
    "zh zh-cn zh-tw en fr pt pt-br es ja tr ru ar ko th it de vi ms id tl hi pl nl "
    "km my fa gu ur te mr he bn ta uk bo kk mn ug yue cs".split()
)

GGUF_MODEL_CONFIGS: dict[str, GGUFModelConfig] = {
    "vntl_llama3_8b_v2": GGUFModelConfig("vntl-llama3-8b-v2-hf-q8_0.gguf", _JA, _EN),
    "lfm2_350m_enjp_mt": GGUFModelConfig(
        "LFM2-350M-ENJP-MT-Q4_0.gguf", _JA | _EN, _EN | _JA, n_ctx=1024
    ),
    "sakura_galtransl_7b_v3_7": GGUFModelConfig("Sakura-Galtransl-7B-v3.7-IQ4_XS.gguf", _JA, _ZH_CN),
    "sakura_1_5b_qwen2_5_v1_0": GGUFModelConfig("sakura-1.5b-qwen2.5-v1.0-Q5KS.gguf", _JA, _ZH_CN),
    "hunyuan_7b_mt_v1_0": GGUFModelConfig(
        "Hunyuan-MT-7B-q4_k_m.gguf", _HUNYUAN_LANGUAGES, _HUNYUAN_LANGUAGES
    ),
}

_SYSTEM_PROMPT = (
    "You are a professional manga translator. "
    "Translate {source_language} manga dialogue into natural {target_language} "
    "that fits inside speech bubbles. "
    "Preserve character voice, emotional tone, relationship nuance, emphasis, "
    "and sound effects naturally. Keep the wording concise. "
    "Do not add notes, explanations, or romanization. "
    'If the input contains <block id="N">...</block>, translate only the text '
    "inside each block. Keep every block tag exactly unchanged, including ids, "
    "order, and block count. Do not merge blocks, split blocks, or add any text "
    "outside the blocks."
)
_BLOCK_PATTERN = re.compile(r'<block\s+id="([^"]+)">(.*?)</block>', re.DOTALL)
_TEMPERATURE = 0.1
_MAX_TOKENS = 1000
_HUNYUAN_TEMPERATURE = 0.7
_HUNYUAN_TOP_P = 0.6
_HUNYUAN_TOP_K = 20
_HUNYUAN_REPEAT_PENALTY = 1.05
# Dialogue bubbles are short. A bounded per-bubble output avoids spending the
# full chapter's time budget on an overlong completion.
_HUNYUAN_MAX_TOKENS = 512


class _ChatModel(Protocol):
    def create_chat_completion(
        self,
        *,
        messages: list[dict[str, str]],
        temperature: float,
        max_tokens: int,
        top_p: float = 0.95,
        top_k: int = 40,
        repeat_penalty: float = 1.0,
    ) -> JsonValue: ...


def _format_blocks(regions: tuple[TranslationInputRegion, ...]) -> str:
    return "\n".join(
        f'<block id="{region.id}">{region.text.strip()}</block>'
        for region in regions
        if region.text.strip()
    )


def _parse_block_translations(
    raw: str, regions: tuple[TranslationInputRegion, ...]
) -> dict[str, str]:
    results = {match.group(1): match.group(2).strip() for match in _BLOCK_PATTERN.finditer(raw)}
    if results or not regions:
        return results
    # Small models sometimes drop the tags; fall back to one line per region.
    lines = [line.strip() for line in raw.splitlines() if line.strip()]
    return {region.id: line for region, line in zip(regions, lines, strict=False)}


def _hunyuan_user_prompt(
    source_text: str,
    *,
    target_language: str,
    adult_content_fidelity: bool,
) -> str:
    instruction = (
        f"Translate the following segment into {target_language}, "
        "without additional explanation."
    )
    if adult_content_fidelity:
        instruction += (
            " Preserve explicit adult language faithfully when it appears in the source. "
            "Do not censor, euphemize, soften, omit, or invent detail."
        )
    return f"{instruction}\n\n{source_text.strip()}"


def _completion_text(output: JsonValue) -> str:
    if not isinstance(output, dict):
        return ""
    choices = output.get("choices")
    if not isinstance(choices, list) or not choices:
        return ""
    first = choices[0]
    if not isinstance(first, dict):
        return ""
    message = first.get("message")
    if not isinstance(message, dict):
        return ""
    content = message.get("content")
    return content.strip() if isinstance(content, str) else ""


class GGUFLocalTranslator(LocalTranslatorBase):
    def __init__(self, model_key: str, model_dir: str | Path | None = None) -> None:
        config = GGUF_MODEL_CONFIGS.get(model_key) or load_custom_gguf_configs().get(
            model_key
        )
        if config is None:
            raise LocalModelError(f"Unknown GGUF model: {model_key}")
        super().__init__(key=model_key, model_dir=model_dir)
        self.key = model_key
        self.name = config.name or model_key.replace("_", " ").title()
        self._config = config
        self._llm: _ChatModel | None = None

    def _validate_language_pair(self, request: TranslationRequest) -> None:
        source = request.source_language.lower()
        target = request.target_language.lower()
        if source not in self._config.source_languages or target not in self._config.target_languages:
            raise UnsupportedLanguagePairError(
                self.key, request.source_language, request.target_language
            )

    def _ensure_runtime(self) -> None:
        if self._llm is not None:
            return
        try:
            from llama_cpp import Llama  # pyright: ignore[reportMissingImports]
        except ImportError as exc:
            raise LocalModelError("llama-cpp-python is not installed.") from exc

        gguf_path = self.model_dir / self._config.gguf_file
        if not gguf_path.is_file():
            raise LocalModelError(f"GGUF model not found: {gguf_path}")

        logger.info("translation.gguf.loading", extra={"translator": self.key, "path": str(gguf_path)})
        self._llm = cast(
            _ChatModel,
            Llama(
                model_path=str(gguf_path),
                n_ctx=self._config.n_ctx,
                n_gpu_layers=self._config.n_gpu_layers,
                verbose=False,
            ),
        )

    def _infer(self, request: TranslationRequest) -> list[TranslationTextResult]:
        if self._llm is None:
            raise LocalModelError(f"{self.key} runtime is not loaded.")

        if self.key == "hunyuan_7b_mt_v1_0":
            # Hunyuan-MT has no default system prompt. Follow the vendor's
            # translation prompt and sampling settings, and translate each
            # bubble separately so markup cannot be mistaken for source text.
            target_language = get_language_label(request.target_language)
            results: list[TranslationTextResult] = []
            for region in request.regions:
                source_text = region.text.strip()
                if not source_text:
                    results.append(self._result(region, ""))
                    continue
                output = self._llm.create_chat_completion(
                    messages=[
                        {
                            "role": "user",
                            "content": _hunyuan_user_prompt(
                                source_text,
                                target_language=target_language,
                                adult_content_fidelity=request.adult_content_fidelity,
                            ),
                        }
                    ],
                    temperature=_HUNYUAN_TEMPERATURE,
                    top_p=_HUNYUAN_TOP_P,
                    top_k=_HUNYUAN_TOP_K,
                    repeat_penalty=_HUNYUAN_REPEAT_PENALTY,
                    max_tokens=_HUNYUAN_MAX_TOKENS,
                )
                results.append(self._result(region, _completion_text(output)))
            return results

        system_prompt = _SYSTEM_PROMPT.format(
            source_language=get_language_label(request.source_language),
            target_language=get_language_label(request.target_language),
        )
        if request.adult_content_fidelity:
            system_prompt += (
                "\n\nADULT CONTENT FIDELITY:\n"
                "Faithfully translate explicit adult dialogue in the source. Preserve its meaning, "
                "degree of explicitness, tone, and intensity. Do not censor, euphemize, soften, "
                "omit, sanitize, or invent detail."
            )
        output = self._llm.create_chat_completion(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": _format_blocks(request.regions)},
            ],
            temperature=_TEMPERATURE,
            max_tokens=_MAX_TOKENS,
        )
        translations = _parse_block_translations(_completion_text(output), request.regions)
        return [self._result(region, translations.get(region.id, "")) for region in request.regions]
