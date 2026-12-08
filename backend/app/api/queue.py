"""
Interpreter queue and review endpoints.
GET /queue — list segments needing review
POST /segments/{id}/approve
POST /segments/{id}/edit
POST /segments/{id}/reject
"""
from __future__ import annotations
import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.models.db_models import Submission, Segment
from backend.app.models.schemas import (
    SegmentResponse, Mismatch, ApproveRequest, EditRequest, RejectRequest
)
from backend.app.pipeline.orchestrator import process_segment
from backend.app.pipeline.audit import log_event
from backend.app.providers.factory import get_provider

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


@router.get("/queue")
def get_queue(db: Session = Depends(get_db)):
    """Return all segments with review_status=PENDING (HIGH or MEDIUM risk)."""
    segments = (
        db.query(Segment)
        .filter(Segment.review_status == "PENDING")
        .order_by(Segment.created_at.asc())
        .all()
    )
    return {"segments": [_segment_to_response(s).model_dump() for s in segments]}


@router.post("/segments/{segment_id}/approve")
def approve_segment(segment_id: str, body: ApproveRequest, db: Session = Depends(get_db)):
    seg = db.query(Segment).filter(Segment.id == segment_id).first()
    if not seg:
        raise HTTPException(status_code=404, detail="Segment not found")

    before = {"review_status": seg.review_status}
    seg.review_status = "APPROVED"
    db.commit()

    log_event(
        db,
        actor=body.actor,
        event_type="SEGMENT_APPROVED",
        submission_id=seg.submission_id,
        before=before,
        after={"review_status": "APPROVED", "segment_id": segment_id},
    )

    _maybe_finalize(seg.submission_id, db)
    return {"status": "approved", "segment_id": segment_id}


@router.post("/segments/{segment_id}/edit")
def edit_segment(segment_id: str, body: EditRequest, db: Session = Depends(get_db)):
    seg = db.query(Segment).filter(Segment.id == segment_id).first()
    if not seg:
        raise HTTPException(status_code=404, detail="Segment not found")

    before = {
        "review_status": seg.review_status,
        "translated_text": seg.translated_text,
    }

    # Re-run steps 3–6 on the edited translation
    provider = get_provider()
    target_lang = db.query(Submission).filter(Submission.id == seg.submission_id).first().target_language

    try:
        result = process_segment(seg.source_text, target_lang, provider)
        # Override the translated text with the editor's version
        back_translated = provider.back_translate(
            body.edited_translation, source_language=target_lang
        )
        from backend.app.pipeline.comparison import compare_medications
        from backend.app.pipeline.risk import assign_risk_tier
        from backend.app.providers.extraction import parse_extraction_response
        import json as _json

        back_extraction = provider.extract_medications(back_translated, language="en")
        source_extraction = provider.extract_medications(seg.source_text, language="en")
        mismatches = compare_medications(source_extraction.medications, back_extraction.medications)
        risk_tier = assign_risk_tier(mismatches, source_extraction.medications, back_extraction.extraction_failed)

        seg.edited_translation = body.edited_translation
        seg.back_translated_text = back_translated
        seg.mismatches_json = _json.dumps([m.model_dump() for m in mismatches])
        seg.risk_tier = risk_tier
        seg.review_status = "EDITED"
    except Exception as e:
        seg.edited_translation = body.edited_translation
        seg.review_status = "EDITED"

    db.commit()

    log_event(
        db,
        actor=body.actor,
        event_type="SEGMENT_EDITED",
        submission_id=seg.submission_id,
        before=before,
        after={"edited_translation": body.edited_translation[:200], "segment_id": segment_id},
    )

    _maybe_finalize(seg.submission_id, db)
    return {"status": "edited", "segment_id": segment_id, "risk_tier": seg.risk_tier}


@router.post("/segments/{segment_id}/reject")
def reject_segment(segment_id: str, body: RejectRequest, db: Session = Depends(get_db)):
    seg = db.query(Segment).filter(Segment.id == segment_id).first()
    if not seg:
        raise HTTPException(status_code=404, detail="Segment not found")

    before = {"review_status": seg.review_status}
    seg.review_status = "REJECTED"
    seg.reviewer_note = body.reason
    db.commit()

    log_event(
        db,
        actor=body.actor,
        event_type="SEGMENT_REJECTED",
        submission_id=seg.submission_id,
        before=before,
        after={"review_status": "REJECTED", "reason": body.reason, "segment_id": segment_id},
    )

    return {"status": "rejected", "segment_id": segment_id}


def _maybe_finalize(submission_id: str, db: Session):
    """Mark submission FINAL if all flagged segments are resolved."""
    submission = db.query(Submission).filter(Submission.id == submission_id).first()
    if not submission:
        return
    pending = (
        db.query(Segment)
        .filter(Segment.submission_id == submission_id)
        .filter(Segment.review_status == "PENDING")
        .count()
    )
    if pending == 0:
        submission.status = "FINAL"
        db.commit()
        log_event(
            db,
            actor="system",
            event_type="SUBMISSION_FINALIZED",
            submission_id=submission_id,
            after={"status": "FINAL"},
        )
