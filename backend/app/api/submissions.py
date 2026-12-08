"""
Submissions API endpoints.
POST /submissions — submit text for translation and analysis
GET /submissions/{id} — get submission with segments
"""
from __future__ import annotations
import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.core.config import SUPPORTED_LANGUAGES
from backend.app.models.db_models import Submission, Segment
from backend.app.models.schemas import (
    SubmissionCreate, SubmissionResponse, SegmentResponse, Mismatch
)
from backend.app.providers.factory import get_provider
from backend.app.pipeline.orchestrator import run_pipeline
from backend.app.pipeline.audit import log_event

router = APIRouter()


def _segment_to_response(seg: Segment) -> SegmentResponse:
    mismatches = []
    if seg.mismatches_json:
        raw = json.loads(seg.mismatches_json)
        mismatches = [Mismatch(**m) for m in raw]
    return SegmentResponse(
        id=seg.id,
        submission_id=seg.submission_id,
        source_text=seg.source_text,
        translated_text=seg.translated_text,
        back_translated_text=seg.back_translated_text,
        mismatches=mismatches,
        risk_tier=seg.risk_tier,
        review_status=seg.review_status,
        reviewer_note=seg.reviewer_note,
        edited_translation=seg.edited_translation,
    )


@router.post("/submissions", response_model=SubmissionResponse, status_code=201)
def create_submission(body: SubmissionCreate, db: Session = Depends(get_db)):
    if body.target_language not in SUPPORTED_LANGUAGES:
        raise HTTPException(
            status_code=422,
            detail=f"Unsupported language '{body.target_language}'. Supported: {list(SUPPORTED_LANGUAGES.keys())}",
        )
    if not body.source_text.strip():
        raise HTTPException(status_code=422, detail="source_text cannot be empty")

    submission = Submission(
        source_text=body.source_text,
        target_language=body.target_language,
    )
    db.add(submission)
    db.commit()
    db.refresh(submission)

    log_event(
        db,
        actor="system",
        event_type="SUBMISSION_CREATED",
        submission_id=submission.id,
        after={"source_text_preview": body.source_text[:200], "target_language": body.target_language},
    )

    provider = get_provider()
    run_pipeline(submission, provider, db)
    db.refresh(submission)

    log_event(
        db,
        actor="system",
        event_type="PIPELINE_COMPLETE",
        submission_id=submission.id,
        after={"status": submission.status, "pct_needs_review": submission.pct_needs_review},
    )

    return submission


@router.get("/submissions/{submission_id}", response_model=dict)
def get_submission(submission_id: str, db: Session = Depends(get_db)):
    submission = db.query(Submission).filter(Submission.id == submission_id).first()
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")

    segments = [_segment_to_response(s) for s in submission.segments]
    return {
        "submission": SubmissionResponse.model_validate(submission).model_dump(),
        "segments": [s.model_dump() for s in segments],
    }
