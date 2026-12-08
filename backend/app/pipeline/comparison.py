"""
Deterministic medication comparison logic.
Compares source medications against translated medications using
only normalization — never an LLM.
"""
from __future__ import annotations
from typing import Optional
from backend.app.models.schemas import MedicationExtraction, Mismatch
from backend.app.pipeline.normalization import (
    canonicalize_unit,
    normalize_drug_name,
    frequency_to_per_day,
)

# Tolerance for numeric comparisons (5%)
NUMERIC_TOLERANCE = 0.05


def _effective_freq(med: MedicationExtraction) -> Optional[float]:
    """Get effective frequency per day, resolving interval_hours if needed."""
    if med.frequency_per_day is not None:
        return float(med.frequency_per_day)
    if med.interval_hours is not None and med.interval_hours > 0:
        return 24.0 / med.interval_hours
    return None


def _approx_equal(a: Optional[float], b: Optional[float], tol: float = NUMERIC_TOLERANCE) -> bool:
    if a is None or b is None:
        return a is b  # both None → equal; one None → not equal
    if a == 0 and b == 0:
        return True
    if a == 0 or b == 0:
        return abs(a - b) < tol
    return abs(a - b) / max(abs(a), abs(b)) <= tol


def compare_medications(
    source_meds: list[MedicationExtraction],
    translated_meds: list[MedicationExtraction],
) -> list[Mismatch]:
    """
    Compare source medication list against translated medication list.
    Returns a list of Mismatch objects. Empty list means no mismatches.
    """
    mismatches: list[Mismatch] = []

    # Normalize drug names for matching
    src_map: dict[str, MedicationExtraction] = {
        normalize_drug_name(m.drug): m for m in source_meds
    }
    trs_map: dict[str, MedicationExtraction] = {
        normalize_drug_name(m.drug): m for m in translated_meds
    }

    src_names = set(src_map.keys())
    trs_names = set(trs_map.keys())

    # Missing medications (in source but not in translation)
    missing = src_names - trs_names
    extra = trs_names - src_names

    # If there is exactly one missing and one extra, it may be a drug swap (DRUG_MISMATCH)
    if len(missing) == 1 and len(extra) == 1:
        src_drug = next(iter(missing))
        trs_drug = next(iter(extra))
        mismatches.append(Mismatch(
            mismatch_type="DRUG_MISMATCH",
            field="drug",
            drug_name=src_drug,
            source_value=src_drug,
            translated_value=trs_drug,
            severity="HIGH",
        ))
    else:
        for name in missing:
            mismatches.append(Mismatch(
                mismatch_type="MISSING_MEDICATION",
                drug_name=name,
                source_value=name,
                translated_value=None,
                severity="HIGH",
            ))
        for name in extra:
            mismatches.append(Mismatch(
                mismatch_type="EXTRA_MEDICATION",
                drug_name=name,
                source_value=None,
                translated_value=name,
                severity="HIGH",
            ))

    # Field-by-field comparison for matched medications
    for name in src_names & trs_names:
        src = src_map[name]
        trs = trs_map[name]

        # Drug name canonical match — if the normalized names differ, it's a drug mismatch
        # (can happen when two different drugs both lack synonyms)
        src_norm = normalize_drug_name(src.drug)
        trs_norm = normalize_drug_name(trs.drug)
        if src_norm != trs_norm:
            mismatches.append(Mismatch(
                mismatch_type="DRUG_MISMATCH",
                field="drug",
                drug_name=src_norm,
                source_value=src.drug,
                translated_value=trs.drug,
                severity="HIGH",
            ))

        # Dose value
        if not _approx_equal(src.dose_value, trs.dose_value):
            mismatches.append(Mismatch(
                mismatch_type="DOSE_MISMATCH",
                field="dose_value",
                drug_name=name,
                source_value=src.dose_value,
                translated_value=trs.dose_value,
                severity="HIGH",
            ))

        # Dose unit
        src_unit = canonicalize_unit(src.dose_unit)
        trs_unit = canonicalize_unit(trs.dose_unit)
        if src_unit != trs_unit and not (src_unit is None and trs_unit is None):
            mismatches.append(Mismatch(
                mismatch_type="UNIT_MISMATCH",
                field="dose_unit",
                drug_name=name,
                source_value=src_unit,
                translated_value=trs_unit,
                severity="HIGH",
            ))

        # Frequency — normalize both to per-day
        src_freq = _effective_freq(src)
        trs_freq = _effective_freq(trs)
        if not _approx_equal(src_freq, trs_freq):
            mismatches.append(Mismatch(
                mismatch_type="FREQUENCY_MISMATCH",
                field="frequency",
                drug_name=name,
                source_value=src_freq,
                translated_value=trs_freq,
                severity="HIGH",
            ))

        # Duration
        if not _approx_equal(src.duration_days, trs.duration_days):
            mismatches.append(Mismatch(
                mismatch_type="DURATION_MISMATCH",
                field="duration_days",
                drug_name=name,
                source_value=src.duration_days,
                translated_value=trs.duration_days,
                severity="MEDIUM",
            ))

    return mismatches
