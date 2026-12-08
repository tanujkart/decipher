# Decipher Evaluation Results

**Generated:** 2026-12-08T21:55:45.734414+00:00
**Provider:** replay
**Dataset size:** 40 samples

## Detection Rate by Error Type

| Error Type | Detected | Total | Detection Rate | Baseline Rate |
|---|---|---|---|---|
| change_dose_number | 37 | 37 | 100.0% | 0.0% |
| change_frequency | 34 | 37 | 91.9% | 0.0% |
| swap_drug | 37 | 37 | 100.0% | 0.0% |
| change_duration | 37 | 37 | 100.0% | 0.0% |
| drop_medication | 37 | 37 | 100.0% | 100.0% |

## Summary

- **Overall detection rate:** 98.4%
- **False positive rate:** 0.0%
- **Average % sent to human review:** 100.0%

## Baseline Comparison

The baseline (Levenshtein similarity < 0.85) achieved an overall detection rate of **20.0%** with a false positive rate of **0.0%**.

The decipher system outperforms the baseline particularly on subtle errors like dose and frequency mismatches.

---
*Prototype for demonstration. Not clinically validated. Not for patient care.*