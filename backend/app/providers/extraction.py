"""
Extraction schema validation and JSON parsing with retry logic.
"""
from __future__ import annotations
import json
import re
from typing import Optional
from pydantic import ValidationError
from backend.app.models.schemas import MedicationExtraction, ExtractionResult


def _extract_json_block(text: str) -> Optional[str]:
    """Find and extract a JSON object or array from a string."""
    # Try to find ```json ... ``` fenced block first
    fenced = re.search(r'```json\s*([\s\S]+?)\s*```', text, re.IGNORECASE)
    if fenced:
        return fenced.group(1)
    # Try bare JSON object/array
    text = text.strip()
    for start_char, end_char in [('{', '}'), ('[', ']')]:
        start = text.find(start_char)
        end = text.rfind(end_char)
        if start != -1 and end != -1 and end > start:
            return text[start:end + 1]
    return None


def parse_extraction_response(raw_response: str, source_text: str) -> ExtractionResult:
    """
    Parse an LLM extraction response into a validated ExtractionResult.
    Returns ExtractionResult with extraction_failed=True on parse failure.
    """
    json_str = _extract_json_block(raw_response)
    if not json_str:
        return ExtractionResult(
            medications=[],
            raw_text=source_text,
            extraction_failed=True,
            failure_reason="No JSON found in LLM response",
        )

    try:
        data = json.loads(json_str)
    except json.JSONDecodeError as e:
        return ExtractionResult(
            medications=[],
            raw_text=source_text,
            extraction_failed=True,
            failure_reason=f"JSON parse error: {e}",
        )

    # Normalize: accept {"medications": [...]} or just [...]
    if isinstance(data, dict):
        meds_data = data.get("medications", data.get("drugs", []))
        if not isinstance(meds_data, list):
            meds_data = [data]  # single medication object
    elif isinstance(data, list):
        meds_data = data
    else:
        return ExtractionResult(
            medications=[],
            raw_text=source_text,
            extraction_failed=True,
            failure_reason="Unexpected JSON structure (not dict or list)",
        )

    medications: list[MedicationExtraction] = []
    for med_data in meds_data:
        if not isinstance(med_data, dict):
            continue
        # Normalize field names
        normalized = _normalize_med_fields(med_data)
        try:
            med = MedicationExtraction(**normalized)
            medications.append(med)
        except (ValidationError, TypeError):
            # Skip malformed individual entries but continue
            pass

    if not medications and meds_data:
        return ExtractionResult(
            medications=[],
            raw_text=source_text,
            extraction_failed=True,
            failure_reason="All medication entries failed validation",
        )

    return ExtractionResult(
        medications=medications,
        raw_text=source_text,
        extraction_failed=False,
    )


def _normalize_med_fields(data: dict) -> dict:
    """Normalize various field name variants from the LLM."""
    result = dict(data)
    # Map common variants
    aliases = {
        "medication": "drug",
        "medicine": "drug",
        "name": "drug",
        "drug_name": "drug",
        "dosage": "dose_value",
        "dose": "dose_value",
        "unit": "dose_unit",
        "dosage_unit": "dose_unit",
        "frequency": "frequency_per_day",
        "freq": "frequency_per_day",
        "interval": "interval_hours",
        "duration": "duration_days",
        "days": "duration_days",
        "instructions": "special_instructions",
        "notes": "special_instructions",
    }
    for alias, canonical in aliases.items():
        if alias in result and canonical not in result:
            result[canonical] = result.pop(alias)

    # Convert frequency string to per_day if it's a string
    from backend.app.pipeline.normalization import frequency_to_per_day
    if "frequency_per_day" in result and isinstance(result["frequency_per_day"], str):
        result["frequency_per_day"] = frequency_to_per_day(result["frequency_per_day"])

    # Ensure confidence has a value
    if "confidence" not in result:
        result["confidence"] = 0.9

    return result
