"""
Unit tests for normalization and comparison logic (TDD — written before implementation).
"""
import pytest
from backend.app.pipeline.normalization import (
    canonicalize_unit,
    normalize_number_words,
    frequency_to_per_day,
    normalize_drug_name,
)
from backend.app.pipeline.comparison import compare_medications
from backend.app.models.schemas import MedicationExtraction


# ── Unit canonicalization ─────────────────────────────────────────────────────

def test_unit_mg():
    assert canonicalize_unit("mg") == "mg"
    assert canonicalize_unit("MG") == "mg"
    assert canonicalize_unit("milligram") == "mg"
    assert canonicalize_unit("milligrams") == "mg"

def test_unit_mcg():
    assert canonicalize_unit("mcg") == "mcg"
    assert canonicalize_unit("µg") == "mcg"
    assert canonicalize_unit("ug") == "mcg"
    assert canonicalize_unit("microgram") == "mcg"
    assert canonicalize_unit("micrograms") == "mcg"

def test_unit_ml():
    assert canonicalize_unit("mL") == "mL"
    assert canonicalize_unit("ml") == "mL"
    assert canonicalize_unit("milliliter") == "mL"
    assert canonicalize_unit("milliliters") == "mL"
    assert canonicalize_unit("millilitre") == "mL"

def test_unit_tablet():
    assert canonicalize_unit("tablet") == "tablet"
    assert canonicalize_unit("tablets") == "tablet"
    assert canonicalize_unit("tab") == "tablet"
    assert canonicalize_unit("tabs") == "tablet"

def test_unit_capsule():
    assert canonicalize_unit("capsule") == "capsule"
    assert canonicalize_unit("capsules") == "capsule"
    assert canonicalize_unit("cap") == "capsule"
    assert canonicalize_unit("caps") == "capsule"

def test_unit_unknown():
    assert canonicalize_unit("unit") == "unit"
    assert canonicalize_unit("unknown_thing") == "unknown_thing"


# ── Number word normalization ─────────────────────────────────────────────────

def test_number_words_basic():
    assert normalize_number_words("one") == 1.0
    assert normalize_number_words("two") == 2.0
    assert normalize_number_words("three") == 3.0
    assert normalize_number_words("four") == 4.0
    assert normalize_number_words("five") == 5.0
    assert normalize_number_words("ten") == 10.0
    assert normalize_number_words("twelve") == 12.0
    assert normalize_number_words("twenty") == 20.0

def test_number_words_fractions():
    assert normalize_number_words("one-half") == 0.5
    assert normalize_number_words("one half") == 0.5
    assert normalize_number_words("1/2") == 0.5
    assert normalize_number_words("one-quarter") == 0.25
    assert normalize_number_words("1/4") == 0.25

def test_number_words_numeric_string():
    assert normalize_number_words("5") == 5.0
    assert normalize_number_words("2.5") == 2.5
    assert normalize_number_words("0.5") == 0.5

def test_number_words_none():
    assert normalize_number_words(None) is None


# ── Frequency normalization ───────────────────────────────────────────────────

def test_freq_once_daily():
    assert frequency_to_per_day("once daily") == 1.0
    assert frequency_to_per_day("once a day") == 1.0
    assert frequency_to_per_day("every 24 hours") == 1.0
    assert frequency_to_per_day("QD") == 1.0
    assert frequency_to_per_day("qd") == 1.0

def test_freq_twice_daily():
    assert frequency_to_per_day("twice daily") == 2.0
    assert frequency_to_per_day("twice a day") == 2.0
    assert frequency_to_per_day("BID") == 2.0
    assert frequency_to_per_day("bid") == 2.0
    assert frequency_to_per_day("every 12 hours") == 2.0

def test_freq_thrice_daily():
    assert frequency_to_per_day("three times daily") == 3.0
    assert frequency_to_per_day("three times a day") == 3.0
    assert frequency_to_per_day("TID") == 3.0
    assert frequency_to_per_day("every 8 hours") == 3.0

def test_freq_four_times():
    assert frequency_to_per_day("four times daily") == 4.0
    assert frequency_to_per_day("QID") == 4.0
    assert frequency_to_per_day("every 6 hours") == 4.0

def test_freq_every_x_hours():
    assert frequency_to_per_day("every 4 hours") == 6.0
    assert frequency_to_per_day("every 48 hours") == pytest.approx(0.5)

def test_freq_prn():
    assert frequency_to_per_day("as needed") == 0.0
    assert frequency_to_per_day("PRN") == 0.0
    assert frequency_to_per_day("prn") == 0.0

def test_freq_none():
    assert frequency_to_per_day(None) is None


# ── Drug name normalization ───────────────────────────────────────────────────

def test_drug_name_case():
    assert normalize_drug_name("WARFARIN") == "warfarin"
    assert normalize_drug_name("Warfarin") == "warfarin"

def test_drug_name_synonym():
    assert normalize_drug_name("Coumadin") == "warfarin"
    assert normalize_drug_name("COUMADIN") == "warfarin"
    assert normalize_drug_name("Humalog") == "insulin"
    assert normalize_drug_name("Lantus") == "insulin"

def test_drug_name_no_synonym():
    assert normalize_drug_name("metformin") == "metformin"
    assert normalize_drug_name("Amoxicillin") == "amoxicillin"


# ── Comparison logic ──────────────────────────────────────────────────────────

def _med(**kwargs) -> MedicationExtraction:
    defaults = {
        "drug": "metformin",
        "dose_value": 500.0,
        "dose_unit": "mg",
        "route": "oral",
        "frequency_per_day": 2.0,
        "duration_days": 30.0,
        "special_instructions": [],
        "confidence": 0.95,
    }
    defaults.update(kwargs)
    return MedicationExtraction(**defaults)


def test_compare_no_mismatch():
    source = [_med()]
    translated = [_med()]
    mismatches = compare_medications(source, translated)
    assert mismatches == []


def test_compare_dose_mismatch():
    source = [_med(dose_value=500.0)]
    translated = [_med(dose_value=250.0)]
    mismatches = compare_medications(source, translated)
    assert any(m.mismatch_type == "DOSE_MISMATCH" for m in mismatches)


def test_compare_unit_mismatch():
    source = [_med(dose_unit="mg")]
    translated = [_med(dose_unit="mcg")]
    mismatches = compare_medications(source, translated)
    assert any(m.mismatch_type == "UNIT_MISMATCH" for m in mismatches)


def test_compare_frequency_mismatch():
    # "twice daily" (2.0/day) vs "every 12 hours" should NOT be a mismatch
    source = [_med(frequency_per_day=2.0)]
    translated = [_med(interval_hours=12.0, frequency_per_day=None)]
    mismatches = compare_medications(source, translated)
    freq_mismatches = [m for m in mismatches if m.mismatch_type == "FREQUENCY_MISMATCH"]
    assert freq_mismatches == []


def test_compare_frequency_real_mismatch():
    source = [_med(frequency_per_day=1.0)]
    translated = [_med(frequency_per_day=2.0)]
    mismatches = compare_medications(source, translated)
    assert any(m.mismatch_type == "FREQUENCY_MISMATCH" for m in mismatches)


def test_compare_missing_medication():
    source = [_med(drug="warfarin"), _med(drug="metformin")]
    translated = [_med(drug="warfarin")]
    mismatches = compare_medications(source, translated)
    assert any(m.mismatch_type == "MISSING_MEDICATION" for m in mismatches)


def test_compare_extra_medication():
    source = [_med(drug="warfarin")]
    translated = [_med(drug="warfarin"), _med(drug="metformin")]
    mismatches = compare_medications(source, translated)
    assert any(m.mismatch_type == "EXTRA_MEDICATION" for m in mismatches)


def test_compare_drug_mismatch():
    source = [_med(drug="warfarin")]
    translated = [_med(drug="metformin")]
    mismatches = compare_medications(source, translated)
    assert any(m.mismatch_type == "DRUG_MISMATCH" for m in mismatches)


def test_compare_unit_normalization_no_mismatch():
    # "tablet" and "tab" should be treated the same
    source = [_med(dose_unit="tablet")]
    translated = [_med(dose_unit="tab")]
    mismatches = compare_medications(source, translated)
    unit_mismatches = [m for m in mismatches if m.mismatch_type == "UNIT_MISMATCH"]
    assert unit_mismatches == []


def test_compare_mg_vs_mcg_mismatch():
    # mg vs mcg is a HIGH risk mismatch
    source = [_med(dose_unit="mg")]
    translated = [_med(dose_unit="mcg")]
    mismatches = compare_medications(source, translated)
    assert any(m.mismatch_type == "UNIT_MISMATCH" for m in mismatches)


def test_compare_duration_mismatch():
    source = [_med(duration_days=30.0)]
    translated = [_med(duration_days=14.0)]
    mismatches = compare_medications(source, translated)
    assert any(m.mismatch_type == "DURATION_MISMATCH" for m in mismatches)
