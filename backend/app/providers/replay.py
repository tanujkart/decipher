"""
Replay provider — serves cached LLM responses from eval/replay_cache/.
Keyed by SHA-256 of method+language_pair+input_text.
"""
from __future__ import annotations
import hashlib
import json
import os
from pathlib import Path
from backend.app.providers.base import LLMProvider
from backend.app.models.schemas import ExtractionResult
from backend.app.providers.extraction import parse_extraction_response

REPLAY_CACHE_DIR = Path(__file__).parent.parent.parent.parent / "eval" / "replay_cache"


def _cache_key(method: str, lang_pair: str, text: str) -> str:
    raw = f"{method}:{lang_pair}:{text}"
    return hashlib.sha256(raw.encode()).hexdigest()


def _load_cache(key: str) -> dict | None:
    path = REPLAY_CACHE_DIR / f"{key}.json"
    if path.exists():
        with open(path) as f:
            return json.load(f)
    return None


def _save_cache(key: str, data: dict) -> None:
    REPLAY_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    path = REPLAY_CACHE_DIR / f"{key}.json"
    with open(path, "w") as f:
        json.dump(data, f, indent=2)


class ReplayProvider(LLMProvider):
    """
    Serves cached LLM responses. Never makes live API calls.
    If a cache entry is missing, raises a KeyError.
    """

    def translate(self, text: str, target_language: str, source_language: str = "en") -> str:
        key = _cache_key("translate", f"{source_language}-{target_language}", text)
        cached = _load_cache(key)
        if cached is None:
            raise KeyError(
                f"No replay cache entry for translate({source_language}->{target_language}). "
                f"Key: {key}"
            )
        return cached["response"]

    def back_translate(self, text: str, source_language: str, target_language: str = "en") -> str:
        key = _cache_key("back_translate", f"{source_language}-{target_language}", text)
        cached = _load_cache(key)
        if cached is None:
            raise KeyError(
                f"No replay cache entry for back_translate({source_language}->{target_language}). "
                f"Key: {key}"
            )
        return cached["response"]

    def extract_medications(self, text: str, language: str = "en") -> ExtractionResult:
        key = _cache_key("extract_medications", language, text)
        cached = _load_cache(key)
        if cached is None:
            raise KeyError(
                f"No replay cache entry for extract_medications(lang={language}). "
                f"Key: {key}"
            )
        raw = cached["response"]
        return parse_extraction_response(raw, text)

    def simplify_text(self, text: str, target_language: str) -> str:
        key = _cache_key("simplify_text", target_language, text)
        cached = _load_cache(key)
        if cached is None:
            # Fallback: return the text as-is — simplification is best-effort in replay mode
            return text
        return cached["response"]
