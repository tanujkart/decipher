"""
Deterministic normalization utilities.
All comparisons must go through these functions — no LLM judgment.
"""
from __future__ import annotations
import re
from typing import Optional
from backend.app.core.config import DRUG_SYNONYMS

# ── Unit canonicalization ─────────────────────────────────────────────────────

_UNIT_MAP: dict[str, str] = {
    # milligram
    "mg": "mg", "milligram": "mg", "milligrams": "mg",
    # microgram
    "mcg": "mcg", "µg": "mcg", "ug": "mcg", "microgram": "mcg", "micrograms": "mcg",
    # milliliter
    "ml": "mL", "milliliter": "mL", "milliliters": "mL", "millilitre": "mL", "millilitres": "mL",
    # gram
    "g": "g", "gram": "g", "grams": "g",
    # liter
    "l": "L", "liter": "L", "liters": "L", "litre": "L", "litres": "L",
    # tablet
    "tablet": "tablet", "tablets": "tablet", "tab": "tablet", "tabs": "tablet",
    # capsule
    "capsule": "capsule", "capsules": "capsule", "cap": "capsule", "caps": "capsule",
    # unit (insulin etc.)
    "unit": "unit", "units": "unit", "u": "unit",
    # international unit
    "iu": "IU", "international unit": "IU", "international units": "IU",
    # percent
    "%": "%", "percent": "%",
    # drops
    "drop": "drop", "drops": "drop", "gtt": "drop", "gtts": "drop",
}


def canonicalize_unit(unit: Optional[str]) -> Optional[str]:
    """Normalize a dose unit string to a canonical form."""
    if unit is None:
        return None
    key = unit.strip().lower()
    return _UNIT_MAP.get(key, key)


# ── Number word normalization ─────────────────────────────────────────────────

_WORD_NUMS: dict[str, float] = {
    "zero": 0, "one": 1, "two": 2, "three": 3, "four": 4,
    "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9,
    "ten": 10, "eleven": 11, "twelve": 12, "thirteen": 13, "fourteen": 14,
    "fifteen": 15, "sixteen": 16, "seventeen": 17, "eighteen": 18,
    "nineteen": 19, "twenty": 20,
}

_FRACTION_MAP: dict[str, float] = {
    "one-half": 0.5, "one half": 0.5, "1/2": 0.5,
    "one-quarter": 0.25, "one quarter": 0.25, "1/4": 0.25,
    "three-quarters": 0.75, "three quarters": 0.75, "3/4": 0.75,
    "one-third": 1/3, "one third": 1/3, "1/3": 1/3,
    "two-thirds": 2/3, "two thirds": 2/3, "2/3": 2/3,
}


def normalize_number_words(value: Optional[str | float | int]) -> Optional[float]:
    """
    Convert a number word or string to a float.
    Returns None if value is None or unrecognizable.
    """
    if value is None:
        return None
    if isinstance(value, (int, float)):
        return float(value)
    text = str(value).strip().lower()
    # Check fraction map first
    if text in _FRACTION_MAP:
        return _FRACTION_MAP[text]
    # Try numeric
    try:
        return float(text)
    except ValueError:
        pass
    # Try fraction notation
    if re.match(r'^\d+/\d+$', text):
        num, denom = text.split('/')
        return float(num) / float(denom)
    # Try word
    return _WORD_NUMS.get(text)


# ── Frequency normalization ───────────────────────────────────────────────────

_FREQ_PATTERNS: list[tuple[re.Pattern, float]] = [
    # PRN / as needed
    (re.compile(r'\bprn\b', re.I), 0.0),
    (re.compile(r'\bas\s+needed\b', re.I), 0.0),
    # QD / once daily
    (re.compile(r'\bqd\b', re.I), 1.0),
    (re.compile(r'\bonce\s+(a\s+)?daily\b', re.I), 1.0),
    (re.compile(r'\bonce\s+(a\s+)?day\b', re.I), 1.0),
    (re.compile(r'\bevery\s+24\s+hours?\b', re.I), 1.0),
    (re.compile(r'\b1\s+time[s]?\s+(a\s+)?(day|daily)\b', re.I), 1.0),
    # BID / twice daily
    (re.compile(r'\bbid\b', re.I), 2.0),
    (re.compile(r'\btwice\s+(a\s+)?(day|daily)\b', re.I), 2.0),
    (re.compile(r'\b2\s+times?\s+(a\s+)?(day|daily)\b', re.I), 2.0),
    (re.compile(r'\bevery\s+12\s+hours?\b', re.I), 2.0),
    # TID / three times daily
    (re.compile(r'\btid\b', re.I), 3.0),
    (re.compile(r'\bthree\s+times?\s+(a\s+)?(day|daily)\b', re.I), 3.0),
    (re.compile(r'\b3\s+times?\s+(a\s+)?(day|daily)\b', re.I), 3.0),
    (re.compile(r'\bevery\s+8\s+hours?\b', re.I), 3.0),
    # QID / four times daily
    (re.compile(r'\bqid\b', re.I), 4.0),
    (re.compile(r'\bfour\s+times?\s+(a\s+)?(day|daily)\b', re.I), 4.0),
    (re.compile(r'\b4\s+times?\s+(a\s+)?(day|daily)\b', re.I), 4.0),
    (re.compile(r'\bevery\s+6\s+hours?\b', re.I), 4.0),
]

_EVERY_N_HOURS = re.compile(r'\bevery\s+(\d+(?:\.\d+)?)\s+hours?\b', re.I)


def frequency_to_per_day(freq: Optional[str | float | int]) -> Optional[float]:
    """
    Convert a frequency string or number to times-per-day (float).
    Returns 0.0 for PRN. Returns None if None or unrecognizable.
    interval_hours is handled upstream by the caller.
    """
    if freq is None:
        return None
    if isinstance(freq, (int, float)):
        return float(freq)
    text = str(freq).strip()
    # Check explicit patterns
    for pattern, value in _FREQ_PATTERNS:
        if pattern.search(text):
            return value
    # Generic "every N hours"
    m = _EVERY_N_HOURS.search(text)
    if m:
        hours = float(m.group(1))
        if hours > 0:
            return 24.0 / hours
    # Try as plain number
    try:
        return float(text)
    except ValueError:
        return None


# ── Drug name normalization ───────────────────────────────────────────────────

def normalize_drug_name(drug: Optional[str]) -> Optional[str]:
    """Lowercase + apply brand/generic synonym map."""
    if drug is None:
        return None
    lower = drug.strip().lower()
    return DRUG_SYNONYMS.get(lower, lower)
