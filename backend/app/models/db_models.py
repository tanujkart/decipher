"""
SQLAlchemy ORM models for decipher.
"""
import uuid
import json
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, Integer, Float, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from backend.app.core.database import Base


def utcnow():
    return datetime.now(timezone.utc)


def new_uuid():
    return str(uuid.uuid4())


class Submission(Base):
    __tablename__ = "submissions"

    id = Column(String, primary_key=True, default=new_uuid)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)
    source_text = Column(Text, nullable=False)
    source_hash = Column(String(64), nullable=True)   # SHA-256 of source_text, for audit
    target_language = Column(String(10), nullable=False)
    translated_text = Column(Text, nullable=True)
    status = Column(String(32), default="PENDING", nullable=False)
    # PENDING | PROCESSING | REVIEW_REQUIRED | FINAL
    pct_needs_review = Column(Float, nullable=True)
    patient_options_json = Column(Text, nullable=True)  # JSON: {"large_text": bool, "audio_first": bool}

    segments = relationship("Segment", back_populates="submission", cascade="all, delete-orphan")
    audit_entries = relationship("AuditEntry", back_populates="submission")


class Segment(Base):
    __tablename__ = "segments"

    id = Column(String, primary_key=True, default=new_uuid)
    submission_id = Column(String, ForeignKey("submissions.id"), nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    # Content
    source_text = Column(Text, nullable=False)         # English sentence/paragraph
    translated_text = Column(Text, nullable=True)       # target language
    back_translated_text = Column(Text, nullable=True)  # back to English
    simplified_text = Column(Text, nullable=True)       # simplified target-language version (~5th grade)
    readability_grade = Column(Float, nullable=True)    # Flesch-Kincaid grade level

    # Extracted medication data (JSON strings)
    source_medications_json = Column(Text, nullable=True)
    translated_medications_json = Column(Text, nullable=True)
    back_translated_medications_json = Column(Text, nullable=True)

    # Structured extraction output (JSON strings)
    appointments_json = Column(Text, nullable=True)     # list of Appointment objects
    warnings_json = Column(Text, nullable=True)         # list of Warning objects

    # Pipeline outputs
    schedule_json = Column(Text, nullable=True)         # DailySchedule object
    step_cards_json = Column(Text, nullable=True)       # list of StepCard objects

    # Comparison results
    mismatches_json = Column(Text, nullable=True)       # list of mismatch objects
    risk_tier = Column(String(16), nullable=True)       # HIGH | MEDIUM | LOW

    # Interpreter review
    review_status = Column(String(16), default="PENDING", nullable=False)
    # PENDING | APPROVED | EDITED | REJECTED
    reviewer_note = Column(Text, nullable=True)
    edited_translation = Column(Text, nullable=True)

    submission = relationship("Submission", back_populates="segments")

    def get_mismatches(self):
        return json.loads(self.mismatches_json) if self.mismatches_json else []

    def get_source_medications(self):
        return json.loads(self.source_medications_json) if self.source_medications_json else []


class AuditEntry(Base):
    __tablename__ = "audit_entries"

    id = Column(String, primary_key=True, default=new_uuid)
    submission_id = Column(String, ForeignKey("submissions.id"), nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    actor = Column(String(128), nullable=False)
    event_type = Column(String(64), nullable=False)
    before_json = Column(Text, nullable=True)
    after_json = Column(Text, nullable=True)
    entry_hash = Column(String(64), nullable=False)   # SHA-256 of prev_hash + content
    prev_hash = Column(String(64), nullable=True)     # hash of previous entry (None for first)
    sequence = Column(Integer, nullable=False, default=0)

    submission = relationship("Submission", back_populates="audit_entries")
