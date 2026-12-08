"""
Pydantic schemas for request/response validation.
"""
from __future__ import annotations
from typing import Optional, List, Any
from pydantic import BaseModel, Field
from datetime import datetime


# ── Medication extraction schema ─────────────────────────────────────────────

class MedicationExtraction(BaseModel):
    drug: str
    dose_value: Optional[float] = None
    dose_unit: Optional[str] = None
    route: Optional[str] = None
    frequency_per_day: Optional[float] = None
    interval_hours: Optional[float] = None
    duration_days: Optional[float] = None
    special_instructions: List[str] = Field(default_factory=list)
    confidence: float = Field(ge=0.0, le=1.0, default=1.0)


class ExtractionResult(BaseModel):
    medications: List[MedicationExtraction]
    raw_text: str
    extraction_failed: bool = False
    failure_reason: Optional[str] = None


# ── Mismatch ──────────────────────────────────────────────────────────────────

class Mismatch(BaseModel):
    mismatch_type: str  # DRUG_MISMATCH | DOSE_MISMATCH | etc.
    field: Optional[str] = None
    source_value: Optional[Any] = None
    translated_value: Optional[Any] = None
    drug_name: Optional[str] = None
    severity: str = "HIGH"  # HIGH | MEDIUM | LOW


# ── Submission ────────────────────────────────────────────────────────────────

class SubmissionCreate(BaseModel):
    source_text: str
    target_language: str


class SubmissionResponse(BaseModel):
    id: str
    created_at: datetime
    updated_at: datetime
    source_text: str
    target_language: str
    translated_text: Optional[str] = None
    status: str
    pct_needs_review: Optional[float] = None

    model_config = {"from_attributes": True}


# ── Segment ───────────────────────────────────────────────────────────────────

class SegmentResponse(BaseModel):
    id: str
    submission_id: str
    source_text: str
    translated_text: Optional[str] = None
    back_translated_text: Optional[str] = None
    mismatches: List[Mismatch] = Field(default_factory=list)
    risk_tier: Optional[str] = None
    review_status: str
    reviewer_note: Optional[str] = None
    edited_translation: Optional[str] = None

    model_config = {"from_attributes": True}


# ── Interpreter actions ───────────────────────────────────────────────────────

class ApproveRequest(BaseModel):
    actor: str = "interpreter"


class EditRequest(BaseModel):
    edited_translation: str
    actor: str = "interpreter"


class RejectRequest(BaseModel):
    reason: str
    actor: str = "interpreter"


# ── Audit ─────────────────────────────────────────────────────────────────────

class AuditEntryResponse(BaseModel):
    id: str
    submission_id: Optional[str] = None
    created_at: datetime
    actor: str
    event_type: str
    before_json: Optional[str] = None
    after_json: Optional[str] = None
    entry_hash: str
    prev_hash: Optional[str] = None
    sequence: int

    model_config = {"from_attributes": True}


class AuditVerifyResponse(BaseModel):
    valid: bool
    total_entries: int
    first_break_at: Optional[int] = None
    message: str
