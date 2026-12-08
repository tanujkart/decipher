"""
Pydantic schemas for request/response validation.
"""
from __future__ import annotations
from typing import Optional, List, Any
from pydantic import BaseModel, Field
from datetime import datetime


# ── Patient presentation options ─────────────────────────────────────────────

class PatientOptions(BaseModel):
    large_text: bool = False
    audio_first: bool = False


# ── Medication extraction schema ─────────────────────────────────────────────

class MedicationExtraction(BaseModel):
    drug: str
    dose_value: Optional[float] = None
    dose_unit: Optional[str] = None
    route: Optional[str] = None
    frequency_per_day: Optional[float] = None
    interval_hours: Optional[float] = None
    duration_days: Optional[float] = None
    with_food: Optional[bool] = None           # True = with food, False = without, None = not specified
    special_instructions: List[str] = Field(default_factory=list)
    source_line: Optional[str] = None          # exact verbatim line from source this was drawn from
    confidence: float = Field(ge=0.0, le=1.0, default=1.0)


class Appointment(BaseModel):
    description: str
    when: Optional[str] = None                 # e.g. "in 2 weeks", "Monday 9am"
    location: Optional[str] = None
    source_line: Optional[str] = None


class Warning(BaseModel):
    text: str                                  # the warning/restriction text
    category: str = "general"                  # "symptom" | "restriction" | "emergency" | "general"
    source_line: Optional[str] = None


class ExtractionResult(BaseModel):
    medications: List[MedicationExtraction]
    appointments: List[Appointment] = Field(default_factory=list)
    warnings: List[Warning] = Field(default_factory=list)
    raw_text: str
    extraction_failed: bool = False
    failure_reason: Optional[str] = None


# ── Schedule & conflicts ──────────────────────────────────────────────────────

class ScheduleEntry(BaseModel):
    drug: str
    dose_str: str                              # "500 mg"
    times: List[str]                           # ["8:00 AM", "8:00 PM"]
    with_food: Optional[bool] = None
    notes: List[str] = Field(default_factory=list)


class ScheduleConflict(BaseModel):
    conflict_type: str    # "TIMING_OVERLAP" | "AMBIGUOUS_FREQUENCY" | "MISSING_DOSE" | "FREQUENCY_MISMATCH"
    drugs: List[str]
    description: str


class DailySchedule(BaseModel):
    entries: List[ScheduleEntry]
    conflicts: List[ScheduleConflict]
    has_conflicts: bool


# ── Step card ─────────────────────────────────────────────────────────────────

class StepCard(BaseModel):
    step_number: int
    icon: str                                  # text emoji icon, e.g. "💊"
    title: str                                 # short imperative, e.g. "Take warfarin"
    detail: str                                # one sentence at ~5th-grade level
    when: Optional[str] = None                 # "Every morning" etc.
    warning: Optional[str] = None             # optional safety callout


# ── Simplified output ─────────────────────────────────────────────────────────

class SimplifiedOutput(BaseModel):
    simplified_text: str                       # target-language simplified text, ~5th-grade
    readability_grade: float                   # Flesch-Kincaid grade level (lower = simpler)
    readability_label: str                     # "Grade 4", "Grade 7", etc.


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
    patient_options: PatientOptions = Field(default_factory=PatientOptions)


class SubmissionResponse(BaseModel):
    id: str
    created_at: datetime
    updated_at: datetime
    source_text: str
    source_hash: Optional[str] = None
    target_language: str
    translated_text: Optional[str] = None
    status: str
    pct_needs_review: Optional[float] = None
    patient_options_json: Optional[str] = None

    model_config = {"from_attributes": True}


# ── Segment ───────────────────────────────────────────────────────────────────

class SegmentResponse(BaseModel):
    id: str
    submission_id: str
    source_text: str
    translated_text: Optional[str] = None
    back_translated_text: Optional[str] = None
    simplified_text: Optional[str] = None
    readability_grade: Optional[float] = None
    mismatches: List[Mismatch] = Field(default_factory=list)
    risk_tier: Optional[str] = None
    review_status: str
    reviewer_note: Optional[str] = None
    edited_translation: Optional[str] = None
    # Structured data
    appointments_json: Optional[str] = None
    warnings_json: Optional[str] = None
    schedule_json: Optional[str] = None
    step_cards_json: Optional[str] = None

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
