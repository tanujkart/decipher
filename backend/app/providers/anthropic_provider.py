"""
Anthropic Claude provider.
Only used when ANTHROPIC_API_KEY is set and LLM_PROVIDER=live.
"""
from __future__ import annotations
import hashlib
import json
import os
from pathlib import Path
from backend.app.providers.base import LLMProvider
from backend.app.models.schemas import ExtractionResult
from backend.app.providers.extraction import parse_extraction_response
from backend.app.core.config import get_settings

REPLAY_CACHE_DIR = Path(__file__).parent.parent.parent.parent / "eval" / "replay_cache"

EXTRACTION_PROMPT = """You are a clinical pharmacist reviewing discharge paperwork. \
Extract ALL medications, appointments, and safety warnings from the text below.

Return ONLY a JSON object with this exact schema (no other text):
{
  "medications": [
    {
      "drug": "generic drug name",
      "dose_value": numeric_or_null,
      "dose_unit": "mg|mcg|mL|tablet|capsule|unit|IU|g|drop|%|null",
      "route": "oral|topical|intravenous|intramuscular|subcutaneous|inhaled|ophthalmic|otic|rectal|sublingual|null",
      "frequency_per_day": numeric_times_per_day_or_null,
      "interval_hours": numeric_hours_between_doses_or_null,
      "duration_days": numeric_days_or_null,
      "with_food": true_false_or_null,
      "special_instructions": ["exact instruction text"],
      "source_line": "exact verbatim sentence from the source this came from",
      "confidence": 0.0_to_1.0
    }
  ],
  "appointments": [
    {
      "description": "follow-up with cardiologist",
      "when": "in 2 weeks",
      "location": "clinic name or null",
      "source_line": "exact verbatim sentence from the source"
    }
  ],
  "warnings": [
    {
      "text": "exact warning or restriction text",
      "category": "symptom|restriction|emergency|general",
      "source_line": "exact verbatim sentence from the source"
    }
  ]
}
If a section has no items, use an empty array [].
Text to analyze:
"""

TRANSLATE_PROMPT = """Translate the following medical discharge instructions from {source} to {target}.
Preserve ALL medical terms, drug names, doses, frequencies, and durations EXACTLY.
Return ONLY the translation, no commentary:

"""

BACK_TRANSLATE_PROMPT = """Translate the following text from {source} back to English.
Preserve ALL medical terms, drug names, doses, frequencies, and durations EXACTLY.
Return ONLY the translation, no commentary:

"""

SIMPLIFY_PROMPT = """Rewrite the following medical instructions in simple {target} language \
that a 10-year-old could understand (about 5th-grade reading level).
- Use short sentences (under 15 words).
- Replace medical jargon with everyday words.
- Keep ALL medication names, doses, and times exactly as given — never change numbers.
- Keep warnings clearly stated.
Return ONLY the simplified text, no explanation:

"""


def _save_cache(key: str, method: str, lang_pair: str, input_text: str, response: str) -> None:
    REPLAY_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    path = REPLAY_CACHE_DIR / f"{key}.json"
    data = {
        "fixture": False,
        "method": method,
        "lang_pair": lang_pair,
        "input_preview": input_text[:200],
        "response": response,
    }
    with open(path, "w") as f:
        json.dump(data, f, indent=2)


def _cache_key(method: str, lang_pair: str, text: str) -> str:
    raw = f"{method}:{lang_pair}:{text}"
    return hashlib.sha256(raw.encode()).hexdigest()


class AnthropicProvider(LLMProvider):
    """
    Live Anthropic Claude provider.
    Writes all responses to the replay cache for future deterministic runs.
    """

    def __init__(self):
        import anthropic
        settings = get_settings()
        self._client = anthropic.Anthropic(api_key=settings["anthropic_api_key"])
        self._model = settings["llm_model"]

    def _call(self, prompt: str) -> str:
        message = self._client.messages.create(
            model=self._model,
            max_tokens=4096,
            messages=[{"role": "user", "content": prompt}],
        )
        return message.content[0].text

    def translate(self, text: str, target_language: str, source_language: str = "en") -> str:
        lang_names = {"en": "English", "es": "Spanish", "vi": "Vietnamese"}
        src_name = lang_names.get(source_language, source_language)
        tgt_name = lang_names.get(target_language, target_language)
        prompt = TRANSLATE_PROMPT.format(source=src_name, target=tgt_name) + text
        result = self._call(prompt)
        key = _cache_key("translate", f"{source_language}-{target_language}", text)
        _save_cache(key, "translate", f"{source_language}-{target_language}", text, result)
        return result

    def back_translate(self, text: str, source_language: str, target_language: str = "en") -> str:
        lang_names = {"en": "English", "es": "Spanish", "vi": "Vietnamese"}
        src_name = lang_names.get(source_language, source_language)
        tgt_name = lang_names.get(target_language, target_language)
        prompt = BACK_TRANSLATE_PROMPT.format(source=src_name, target=tgt_name) + text
        result = self._call(prompt)
        key = _cache_key("back_translate", f"{source_language}-{target_language}", text)
        _save_cache(key, "back_translate", f"{source_language}-{target_language}", text, result)
        return result

    def extract_medications(self, text: str, language: str = "en") -> ExtractionResult:
        prompt = EXTRACTION_PROMPT + text
        raw = self._call(prompt)
        key = _cache_key("extract_medications", language, text)
        _save_cache(key, "extract_medications", language, text, raw)
        result = parse_extraction_response(raw, text)
        if result.extraction_failed:
            raw2 = self._call(prompt)
            _save_cache(key + "_retry", "extract_medications", language, text, raw2)
            result = parse_extraction_response(raw2, text)
        return result

    def simplify_text(self, text: str, target_language: str) -> str:
        lang_names = {"en": "English", "es": "Spanish", "vi": "Vietnamese"}
        tgt_name = lang_names.get(target_language, target_language)
        prompt = SIMPLIFY_PROMPT.format(target=tgt_name) + text
        result = self._call(prompt)
        key = _cache_key("simplify_text", target_language, text)
        _save_cache(key, "simplify_text", target_language, text, result)
        return result
