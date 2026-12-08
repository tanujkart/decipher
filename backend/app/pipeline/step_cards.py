"""
Step card generator.
Converts extracted medications and warnings into wikiHow-style step cards.
Deterministic — no LLM — based on structured extraction data.
"""
from __future__ import annotations
from backend.app.models.schemas import (
    MedicationExtraction, Warning, Appointment, StepCard
)
from backend.app.pipeline.schedule import _times_for_med, _dose_str
from backend.app.core.config import HIGH_ALERT_DRUGS
from backend.app.pipeline.normalization import normalize_drug_name

# Route icons
_ROUTE_ICONS = {
    "oral": "💊",
    "subcutaneous": "💉",
    "intravenous": "💉",
    "intramuscular": "💉",
    "inhaled": "🌬",
    "topical": "🖐",
    "ophthalmic": "👁",
    "otic": "👂",
    "rectal": "💊",
    "sublingual": "💊",
}

_WARNING_ICONS = {
    "emergency": "🚨",
    "symptom": "⚠",
    "restriction": "🚫",
    "general": "ℹ",
}


def _route_icon(route: str | None) -> str:
    if not route:
        return "💊"
    return _ROUTE_ICONS.get(route.lower(), "💊")


def _freq_phrase(med: MedicationExtraction) -> str:
    """Short human-readable frequency phrase."""
    instr_lower = " ".join(med.special_instructions).lower()
    if "as needed" in instr_lower or "prn" in instr_lower:
        return "as needed for pain or as directed"
    times = _times_for_med(med)
    if len(times) == 1:
        t = times[0]
        if t == "Bedtime":
            return "every night at bedtime"
        if t == "As needed":
            return "as needed"
        if t == "As directed":
            return "as directed by your doctor"
        return f"every day at {t}"
    if len(times) == 2:
        return f"twice a day — at {times[0]} and {times[1]}"
    return f"{len(times)} times a day"


def _is_high_alert(drug: str) -> bool:
    return normalize_drug_name(drug) in HIGH_ALERT_DRUGS


def generate_step_cards(
    medications: list[MedicationExtraction],
    warnings: list[Warning],
    appointments: list[Appointment],
) -> list[StepCard]:
    """
    Generate step cards for each medication, then one card per warning,
    then one card per appointment.
    """
    cards: list[StepCard] = []
    step = 1

    for med in medications:
        if not med.drug:
            continue

        icon = _route_icon(med.route)
        dose = _dose_str(med)
        freq = _freq_phrase(med)

        # Title: short imperative
        route_verb = {
            "oral": "Take", "subcutaneous": "Inject", "intravenous": "Receive",
            "topical": "Apply", "inhaled": "Inhale", "ophthalmic": "Put",
            "otic": "Put", "sublingual": "Place under your tongue",
        }.get((med.route or "").lower(), "Take")

        title = f"{route_verb} {med.drug}"

        # Detail: one sentence
        detail_parts = [f"{route_verb} {dose} of {med.drug} {freq}."]
        if med.duration_days:
            detail_parts.append(f"Keep taking it for {int(med.duration_days)} days.")
        if med.with_food is True:
            detail_parts.append("Take it with food.")
        elif med.with_food is False:
            detail_parts.append("Take it on an empty stomach.")
        detail = " ".join(detail_parts)

        # When
        times = _times_for_med(med)
        when_str = None
        if times and times[0] not in ("As needed", "As directed"):
            when_str = " and ".join(times)

        # Safety callout for high-alert drugs
        warning_str = None
        if _is_high_alert(med.drug):
            warning_str = f"⚠ High-alert medication. Take exactly as directed. Never change the dose on your own."

        cards.append(StepCard(
            step_number=step,
            icon=icon,
            title=title,
            detail=detail,
            when=when_str,
            warning=warning_str,
        ))
        step += 1

    # Warning cards
    for warn in warnings:
        icon = _WARNING_ICONS.get(warn.category, "ℹ")
        cards.append(StepCard(
            step_number=step,
            icon=icon,
            title="Important safety note" if warn.category == "general" else warn.category.capitalize(),
            detail=warn.text,
            when=None,
            warning=None,
        ))
        step += 1

    # Appointment cards
    for appt in appointments:
        cards.append(StepCard(
            step_number=step,
            icon="📅",
            title="Keep your appointment",
            detail=appt.description,
            when=appt.when,
            warning=None,
        ))
        step += 1

    return cards
