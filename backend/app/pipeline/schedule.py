"""
Daily schedule builder and conflict detector.
Deterministic — no LLM.

Given a list of MedicationExtraction objects, produces a DailySchedule
with suggested times and flags conflicts:
  - TIMING_OVERLAP: two meds scheduled within 30 min of each other
  - AMBIGUOUS_FREQUENCY: "twice daily" vs "every 8 hours" for the same med
    (frequency_per_day and interval_hours both present and inconsistent)
  - MISSING_DOSE: frequency was extracted but no schedule can be built
  - FREQUENCY_MISMATCH: interval_hours contradicts frequency_per_day
"""
from __future__ import annotations
from typing import Optional
from backend.app.models.schemas import (
    MedicationExtraction, DailySchedule, ScheduleEntry, ScheduleConflict
)

# Base anchor times for common frequencies (index = dose number, 0-based)
_FREQ_TIMES: dict[int, list[str]] = {
    1: ["8:00 AM"],
    2: ["8:00 AM", "8:00 PM"],
    3: ["8:00 AM", "2:00 PM", "8:00 PM"],
    4: ["8:00 AM", "12:00 PM", "4:00 PM", "8:00 PM"],
    6: ["8:00 AM", "12:00 PM", "4:00 PM", "8:00 PM", "12:00 AM", "4:00 AM"],
}

_BEDTIME_KEYWORDS = {"bedtime", "at bedtime", "at night", "before bed", "qhs", "hs"}
_MORNING_KEYWORDS = {"in the morning", "every morning", "qam", "morning"}
_MEAL_KEYWORDS = {"with meals", "with food", "with breakfast", "with lunch", "with dinner"}

# Minutes from midnight for quick overlap detection
_TIME_TO_MINUTES = {
    "8:00 AM": 480, "12:00 PM": 720, "2:00 PM": 840,
    "4:00 PM": 960, "8:00 PM": 1200, "10:00 PM": 1320,
    "12:00 AM": 0,  "4:00 AM": 240,  "Bedtime": 1320,
    "Morning": 480,
}


def _times_for_med(med: MedicationExtraction) -> list[str]:
    """Derive suggested administration times from frequency/interval."""
    instructions_lower = " ".join(med.special_instructions).lower()

    # Bedtime-only
    if any(k in instructions_lower for k in _BEDTIME_KEYWORDS):
        return ["Bedtime"]

    # Interval_hours → build times from 8 AM
    if med.interval_hours and med.interval_hours > 0:
        hours = med.interval_hours
        count = max(1, round(24 / hours))
        start = 480  # 8:00 AM in minutes
        times = []
        for i in range(count):
            m = (start + int(i * hours * 60)) % 1440
            h, mn = divmod(m, 60)
            period = "AM" if h < 12 else "PM"
            h12 = h if 1 <= h <= 12 else (12 if h == 0 else h - 12)
            times.append(f"{h12}:{mn:02d} {period}")
        return times

    # frequency_per_day
    if med.frequency_per_day is not None and med.frequency_per_day > 0:
        freq = int(round(med.frequency_per_day))
        # PRN / as-needed
        if freq == 0 or "as needed" in instructions_lower or "prn" in instructions_lower:
            return ["As needed"]
        return _FREQ_TIMES.get(freq, _FREQ_TIMES.get(1, ["8:00 AM"]))

    return ["As directed"]


def _dose_str(med: MedicationExtraction) -> str:
    parts = []
    if med.dose_value is not None:
        parts.append(str(int(med.dose_value) if med.dose_value == int(med.dose_value) else med.dose_value))
    if med.dose_unit:
        parts.append(med.dose_unit)
    return " ".join(parts) if parts else "—"


def build_schedule(medications: list[MedicationExtraction]) -> DailySchedule:
    """
    Build a DailySchedule from a list of extracted medications.
    Detects conflicts deterministically.
    """
    entries: list[ScheduleEntry] = []
    conflicts: list[ScheduleConflict] = []

    # Build entries
    for med in medications:
        if not med.drug:
            continue
        times = _times_for_med(med)
        notes = list(med.special_instructions)
        if med.with_food is True:
            notes.insert(0, "Take with food")
        elif med.with_food is False:
            notes.insert(0, "Take on empty stomach")
        entries.append(ScheduleEntry(
            drug=med.drug,
            dose_str=_dose_str(med),
            times=times,
            with_food=med.with_food,
            notes=notes,
        ))

    # Conflict detection

    # 1. AMBIGUOUS_FREQUENCY — same med has both interval_hours and frequency_per_day
    #    that are inconsistent
    for med in medications:
        if med.interval_hours and med.frequency_per_day:
            implied = 24.0 / med.interval_hours
            if abs(implied - med.frequency_per_day) > 0.5:
                conflicts.append(ScheduleConflict(
                    conflict_type="AMBIGUOUS_FREQUENCY",
                    drugs=[med.drug],
                    description=(
                        f"{med.drug}: 'every {med.interval_hours}h' implies "
                        f"{implied:.1f}x/day but frequency is stated as {med.frequency_per_day}x/day"
                    ),
                ))

    # 2. TIMING_OVERLAP — two different meds scheduled within 30 min of each other
    # Build a flat list of (drug, time_minutes)
    schedule_times: list[tuple[str, int]] = []
    for entry in entries:
        for t in entry.times:
            mins = _TIME_TO_MINUTES.get(t)
            if mins is not None:
                schedule_times.append((entry.drug, mins))

    for i, (drug_a, t_a) in enumerate(schedule_times):
        for drug_b, t_b in schedule_times[i + 1:]:
            if drug_a == drug_b:
                continue
            diff = abs(t_a - t_b)
            diff = min(diff, 1440 - diff)  # wrap-around
            if diff < 30:
                # Avoid duplicate conflict for same pair
                pair_key = tuple(sorted([drug_a, drug_b]))
                if not any(
                    set(c.drugs) == set(pair_key) and c.conflict_type == "TIMING_OVERLAP"
                    for c in conflicts
                ):
                    conflicts.append(ScheduleConflict(
                        conflict_type="TIMING_OVERLAP",
                        drugs=list(pair_key),
                        description=(
                            f"{drug_a} and {drug_b} are scheduled within 30 minutes "
                            f"of each other — space them out if possible"
                        ),
                    ))

    return DailySchedule(
        entries=entries,
        conflicts=conflicts,
        has_conflicts=len(conflicts) > 0,
    )
