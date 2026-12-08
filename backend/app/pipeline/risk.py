"""
Risk tier assignment logic.
Deterministic — no LLM judgment.
"""
from __future__ import annotations
from typing import Optional
from backend.app.models.schemas import Mismatch, MedicationExtraction
from backend.app.pipeline.normalization import normalize_drug_name
from backend.app.core.config import HIGH_ALERT_DRUGS, CONFIDENCE_THRESHOLD

# Mismatch types that always trigger HIGH risk
HIGH_RISK_MISMATCH_TYPES = {
    "DRUG_MISMATCH",
    "DOSE_MISMATCH",
    "UNIT_MISMATCH",
    "FREQUENCY_MISMATCH",
    "MISSING_MEDICATION",
    "EXTRA_MEDICATION",
    "EXTRACTION_FAILED",
}

# Mismatch types that trigger MEDIUM risk
MEDIUM_RISK_MISMATCH_TYPES = {
    "DURATION_MISMATCH",
}


def _contains_high_alert(medications: list[MedicationExtraction]) -> bool:
    for med in medications:
        norm = normalize_drug_name(med.drug)
        if norm and norm.lower() in HIGH_ALERT_DRUGS:
            return True
    return False


def assign_risk_tier(
    mismatches: list[Mismatch],
    source_medications: list[MedicationExtraction],
    extraction_failed: bool = False,
) -> str:
    """
    Determine the risk tier for a segment.
    Returns 'HIGH', 'MEDIUM', or 'LOW'.
    """
    if extraction_failed:
        return "HIGH"

    if _contains_high_alert(source_medications):
        # High-alert drugs are always HIGH unless there are no mismatches at all
        # (They still get reviewed but at HIGH to flag for human)
        return "HIGH"

    for mismatch in mismatches:
        if mismatch.mismatch_type in HIGH_RISK_MISMATCH_TYPES:
            return "HIGH"

    for mismatch in mismatches:
        if mismatch.mismatch_type in MEDIUM_RISK_MISMATCH_TYPES:
            return "MEDIUM"

    # Check confidence below threshold
    for med in source_medications:
        if med.confidence < CONFIDENCE_THRESHOLD:
            return "MEDIUM"

    return "LOW"
