"""
Flesch-Kincaid readability scorer.
Deterministic pure Python — no external library.

Returns the Flesch-Kincaid Grade Level:
  FKGL = 0.39 * (words/sentences) + 11.8 * (syllables/words) - 15.59

Syllable counting uses a simple heuristic that works well for English
and reasonably well for Spanish; for Vietnamese (a tonal monosyllabic
language) every word scores 1 syllable, so the grade reflects sentence
length and word count instead.
"""
from __future__ import annotations
import re


def _count_syllables_word(word: str) -> int:
    """Heuristic syllable count for a single word."""
    word = word.lower().strip(".,!?;:\"'()")
    if not word:
        return 0
    # Remove silent 'e' at end
    word = re.sub(r'e$', '', word)
    # Count vowel groups
    vowels = re.findall(r'[aeiouyáéíóúüàèìòùâêîôûäëïöüãõ]+', word)
    count = len(vowels)
    return max(1, count)


def _count_syllables(text: str) -> int:
    words = re.findall(r"[a-záéíóúüàèìòùâêîôûäëïöüãõ']+", text.lower())
    return sum(_count_syllables_word(w) for w in words)


def _count_words(text: str) -> int:
    return len(re.findall(r'\S+', text))


def _count_sentences(text: str) -> int:
    # Split on sentence-ending punctuation
    sentences = re.split(r'[.!?]+', text)
    return max(1, sum(1 for s in sentences if s.strip()))


def flesch_kincaid_grade(text: str) -> float:
    """
    Compute Flesch-Kincaid Grade Level for the given text.
    Returns a float; < 6 is easy (5th grade or below).
    """
    if not text or not text.strip():
        return 0.0
    words = _count_words(text)
    sentences = _count_sentences(text)
    syllables = _count_syllables(text)
    if words == 0 or sentences == 0:
        return 0.0
    grade = 0.39 * (words / sentences) + 11.8 * (syllables / words) - 15.59
    return round(max(0.0, grade), 1)


def readability_label(grade: float) -> str:
    """Human-readable label for a grade level."""
    g = int(round(grade))
    if g <= 5:
        return f"Grade {g} (Easy)"
    elif g <= 8:
        return f"Grade {g} (Moderate)"
    else:
        return f"Grade {g} (Complex)"
