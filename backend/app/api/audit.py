"""
Audit log API endpoints.
GET /audit — list audit entries
GET /audit/verify — verify hash chain integrity
"""
from __future__ import annotations
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.models.db_models import AuditEntry
from backend.app.models.schemas import AuditEntryResponse, AuditVerifyResponse
from backend.app.pipeline.audit import verify_chain

router = APIRouter()


@router.get("/audit", response_model=dict)
def list_audit(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    entries = (
        db.query(AuditEntry)
        .order_by(AuditEntry.sequence.asc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    total = db.query(AuditEntry).count()
    return {
        "total": total,
        "entries": [AuditEntryResponse.model_validate(e).model_dump() for e in entries],
    }


@router.get("/audit/verify", response_model=AuditVerifyResponse)
def verify_audit(db: Session = Depends(get_db)):
    result = verify_chain(db)
    return AuditVerifyResponse(**result)
