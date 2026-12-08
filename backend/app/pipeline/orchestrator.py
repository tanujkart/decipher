"""
Core pipeline orchestration.
Implements the full 8-step discharge safety pipeline per segment:

1. Extract — structured meds, appointments, warnings from English (with source_line provenance)
2. Translate — to target language
3. Back-translate — independent call
4. Extract from back-translation — verify meaning preserved
5. Compare — deterministic field-by-field mismatch detection
6. Risk tier — HIGH/MEDIUM/LOW
7. Simplify + readability score — 5th-grade target, scored in code
8. Step cards + daily schedule — deterministic from structured data
"""
from __future__ import annotations
import hashlib
import json
from sqlalchemy.orm import Session

from backend.app.models.db_models import Submission, Segment
from backend.app.models.schemas import ExtractionResult, MedicationExtraction
from backend.app.providers.base import LLMProvider
from backend.app.pipeline.comparison import compare_medications
from backend.app.pipeline.risk import assign_risk_tier
from backend.app.pipeline.schedule import build_schedule
from backend.app.pipeline.readability import flesch_kincaid_grade, readability_label
from backend.app.pipeline.step_cards import generate_step_cards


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
    # Step 1: Extract from source English (meds + appointments + warnings + source_line provenance)
    source_extraction: ExtractionResult = provider.extract_medications(segment_text, language="en")

    # Step 2: Translate
    translated_text = provider.translate(segment_text, target_language=target_language)

    # Step 3: Back-translate (independent call)
    back_translated_text = provider.back_translate(translated_text, source_language=target_language)

    # Step 4a: Extract from translated (target language)
    target_extraction: ExtractionResult = provider.extract_medications(
        translated_text, language=target_language
    )

    # Step 4b: Extract from back-translation
    back_extraction: ExtractionResult = provider.extract_medications(
        back_translated_text, language="en"
    )

    # Step 5: Compare source vs back-translated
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

    # Step 7: Simplify translation + readability score
    try:
        simplified_text = provider.simplify_text(translated_text, target_language=target_language)
    except Exception:
        simplified_text = translated_text  # fallback: use translation as-is

    grade = flesch_kincaid_grade(simplified_text)
    grade_label = readability_label(grade)

    # Step 8a: Daily schedule from extracted meds
    schedule = build_schedule(source_extraction.medications)

    # Step 8b: Step cards from meds + warnings + appointments
    cards = generate_step_cards(
        source_extraction.medications,
        source_extraction.warnings,
        source_extraction.appointments,
    )

    return {
        "source_text": segment_text,
        "translated_text": translated_text,
        "back_translated_text": back_translated_text,
        "simplified_text": simplified_text,
        "readability_grade": grade,
        "source_medications_json": json.dumps(
            [m.model_dump() for m in source_extraction.medications]
        ),
        "translated_medications_json": json.dumps(
            [m.model_dump() for m in target_extraction.medications]
        ),
        "back_translated_medications_json": json.dumps(
            [m.model_dump() for m in back_extraction.medications]
        ),
        "appointments_json": json.dumps(
            [a.model_dump() for a in source_extraction.appointments]
        ),
        "warnings_json": json.dumps(
            [w.model_dump() for w in source_extraction.warnings]
        ),
        "schedule_json": json.dumps(schedule.model_dump()),
        "step_cards_json": json.dumps([c.model_dump() for c in cards]),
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
            # Provider failed — mark as HIGH risk, record the error
            result = {
                "source_text": seg_text,
                "translated_text": None,
                "back_translated_text": None,
                "simplified_text": None,
                "readability_grade": None,
                "source_medications_json": "[]",
                "translated_medications_json": "[]",
                "back_translated_medications_json": "[]",
                "appointments_json": "[]",
                "warnings_json": "[]",
                "schedule_json": json.dumps({"entries": [], "conflicts": [], "has_conflicts": False}),
                "step_cards_json": "[]",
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

    submission.pct_needs_review = round(100 * needs_review / total, 1) if total > 0 else 0.0
    submission.translated_text = "\n\n".join(all_translations)
    submission.status = "REVIEW_REQUIRED" if needs_review > 0 else "FINAL"
    db.commit()
