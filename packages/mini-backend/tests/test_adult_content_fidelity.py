"""Regression tests for the opt-in adult-content translation fidelity mode."""

from __future__ import annotations

from pathlib import Path
import sys

MINI_BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(MINI_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(MINI_BACKEND_DIR))

from core.config import clamp_llm_request_settings  # noqa: E402
from models.translation.prompts import _llm_system_prompt  # noqa: E402


def test_adult_content_fidelity_is_opt_in() -> None:
    assert clamp_llm_request_settings(None).adult_content_fidelity is False
    assert clamp_llm_request_settings(
        {"adult_content_fidelity": True}
    ).adult_content_fidelity is True
    assert clamp_llm_request_settings(
        {"adult_content_fidelity": "off"}
    ).adult_content_fidelity is False


def test_adult_fidelity_prompt_preserves_source_tone_without_inventing_detail() -> None:
    ordinary = _llm_system_prompt("ko", "en", True)
    adult = _llm_system_prompt(
        "ko", "en", True, adult_content_fidelity=True
    )

    assert "ADULT CONTENT FIDELITY" not in ordinary
    assert "ADULT CONTENT FIDELITY" in adult
    assert "Do not censor, euphemize, soften, omit, or sanitize" in adult
    assert "Do not invent sexual detail" in adult


def test_adult_fidelity_also_composes_with_sound_effect_mode() -> None:
    prompt = _llm_system_prompt(
        "ko", "en", False, translation_mode="sfx", adult_content_fidelity=True
    )

    assert "specialist sound-effect translator" in prompt
    assert "ADULT CONTENT FIDELITY" in prompt
    assert "Always return an empty notes array" in prompt
