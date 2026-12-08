"""
Hash-chained audit trail.
Every event is recorded with SHA-256 chaining to the previous entry.
"""
from __future__ import annotations
import hashlib
import json
from typing import Optional
from sqlalchemy.orm import Session
from backend.app.models.db_models import AuditEntry


def _compute_hash(prev_hash: Optional[str], content: dict) -> str:
    """SHA-256 of prev_hash + JSON-serialized content."""
    base = (prev_hash or "") + json.dumps(content, sort_keys=True)
    return hashlib.sha256(base.encode()).hexdigest()


def log_event(
    db: Session,
    actor: str,
    event_type: str,
    submission_id: Optional[str] = None,
    before: Optional[dict] = None,
    after: Optional[dict] = None,
) -> AuditEntry:
    """Append one event to the audit trail and return the new entry."""
    # Get the last entry for chaining
    last = (
        db.query(AuditEntry)
        .order_by(AuditEntry.sequence.desc())
        .first()
    )
    prev_hash = last.entry_hash if last else None
    sequence = (last.sequence + 1) if last else 0

    content = {
        "sequence": sequence,
        "actor": actor,
        "event_type": event_type,
        "submission_id": submission_id,
        "before": before,
        "after": after,
    }
    entry_hash = _compute_hash(prev_hash, content)

    entry = AuditEntry(
        submission_id=submission_id,
        actor=actor,
        event_type=event_type,
        before_json=json.dumps(before) if before else None,
        after_json=json.dumps(after) if after else None,
        entry_hash=entry_hash,
        prev_hash=prev_hash,
        sequence=sequence,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


def verify_chain(db: Session) -> dict:
    """
    Recompute the hash chain and report the first break.
    Returns {"valid": bool, "total_entries": int, "first_break_at": int|None}
    """
    entries = db.query(AuditEntry).order_by(AuditEntry.sequence.asc()).all()
    total = len(entries)

    if total == 0:
        return {"valid": True, "total_entries": 0, "first_break_at": None, "message": "No entries"}

    prev_hash = None
    for entry in entries:
        content = {
            "sequence": entry.sequence,
            "actor": entry.actor,
            "event_type": entry.event_type,
            "submission_id": entry.submission_id,
            "before": json.loads(entry.before_json) if entry.before_json else None,
            "after": json.loads(entry.after_json) if entry.after_json else None,
        }
        expected_hash = _compute_hash(prev_hash, content)
        if entry.entry_hash != expected_hash or entry.prev_hash != prev_hash:
            return {
                "valid": False,
                "total_entries": total,
                "first_break_at": entry.sequence,
                "message": f"Chain break at sequence {entry.sequence}",
            }
        prev_hash = entry.entry_hash

    return {
        "valid": True,
        "total_entries": total,
        "first_break_at": None,
        "message": f"Chain intact ({total} entries)",
    }
