"""
Core pipeline orchestration.
Runs the full 7-step medication safety pipeline per segment.
"""
from __future__ import annotations
import json
from typing import Optional
from sqlalchemy.orm import Session

from backend.app.models.db_models import Submission, Segment
from backend.app.models.schemas import ExtractionResult, MedicationExtraction
from backend.app.providers.base import LLMProvider
from backend.app.pipeline.comparison import compare_medications
from backend.app.pipeline.risk import assign_risk_tier


def _split_segments(text: str) -> list[str]:
    """Split text into segments by double newline. Merge short segments."""
    MIN_LEN = 10
    raw = [s.strip() for s in text.split("\n\n")]
    segments: list[str] = []
    buffer = ""
    for s in raw:
        if not s:
            continue
        if len(s) < MIN_LEN:
            buffer = (buffer + " " + s).strip()
        else:
            if buffer:
                s = (buffer + " " + s).strip()
                buffer = ""
            segments.append(s)
    if buffer:
        if segments:
            segments[-1] = (segments[-1] + " " + buffer).strip()
        else:
            segments.append(buffer)
    return segments if segments else [text.strip()]


def process_segment(
    segment_text: str,
    target_language: str,
    provider: LLMProvider,
) -> dict:
    """
    Run the full pipeline for one segment.
    Returns a dict with all pipeline outputs.
    """
    # Step 1: Extract from source English
    source_extraction: ExtractionResult = provider.extract_medications(segment_text, language="en")

    # Step 2: Translate
    translated_text = provider.translate(segment_text, target_language=target_language)

    # Step 3: Back-translate
    back_translated_text = provider.back_translate(translated_text, source_language=target_language)

    # Step 4a: Extract from translated (target language)
    target_extraction: ExtractionResult = provider.extract_medications(
        translated_text, language=target_language
    )

    # Step 4b: Extract from back-translation
    back_extraction: ExtractionResult = provider.extract_medications(
        back_translated_text, language="en"
    )

    # Step 5: Compare source vs back-translated (best signal)
    if source_extraction.extraction_failed or back_extraction.extraction_failed:
        mismatches = []
        extraction_failed = True
    else:
        mismatches = compare_medications(
            source_extraction.medications,
            back_extraction.medications,
        )
        extraction_failed = False

    # Step 6: Risk tier
    risk_tier = assign_risk_tier(
        mismatches=mismatches,
        source_medications=source_extraction.medications,
        extraction_failed=extraction_failed,
    )

    return {
        "source_text": segment_text,
        "translated_text": translated_text,
        "back_translated_text": back_translated_text,
        "source_medications_json": json.dumps(
            [m.model_dump() for m in source_extraction.medications]
        ),
        "translated_medications_json": json.dumps(
            [m.model_dump() for m in target_extraction.medications]
        ),
        "back_translated_medications_json": json.dumps(
            [m.model_dump() for m in back_extraction.medications]
        ),
        "mismatches_json": json.dumps([m.model_dump() for m in mismatches]),
        "risk_tier": risk_tier,
        "review_status": "PENDING" if risk_tier in ("HIGH", "MEDIUM") else "APPROVED",
    }


def run_pipeline(submission: Submission, provider: LLMProvider, db: Session) -> None:
    """
    Run the full pipeline for a submission. Modifies the submission in-place.
    Updates all segments and sets the final submission status.
    """
    submission.status = "PROCESSING"
    db.commit()

    segments_text = _split_segments(submission.source_text)
    total = len(segments_text)
    needs_review = 0
    all_translations: list[str] = []

    for seg_text in segments_text:
        try:
            result = process_segment(seg_text, submission.target_language, provider)
        except Exception as e:
            # Provider failed — mark as HIGH risk
            result = {
                "source_text": seg_text,
                "translated_text": None,
                "back_translated_text": None,
                "source_medications_json": "[]",
                "translated_medications_json": "[]",
                "back_translated_medications_json": "[]",
                "mismatches_json": json.dumps([{
                    "mismatch_type": "EXTRACTION_FAILED",
                    "field": None,
                    "source_value": None,
                    "translated_value": None,
                    "drug_name": None,
                    "severity": "HIGH",
                }]),
                "risk_tier": "HIGH",
                "review_status": "PENDING",
            }

        all_translations.append(result.get("translated_text") or "")
        segment = Segment(
            submission_id=submission.id,
            **{k: v for k, v in result.items()},
        )
        db.add(segment)

        if result["risk_tier"] in ("HIGH", "MEDIUM"):
            needs_review += 1

    # Step 7: overall percent needing review
    submission.pct_needs_review = round(100 * needs_review / total, 1) if total > 0 else 0.0
    submission.translated_text = "\n\n".join(all_translations)
    # Determine overall submission status
    if needs_review > 0:
        submission.status = "REVIEW_REQUIRED"
    else:
        submission.status = "FINAL"

    db.commit()
