"""
Provider interface (abstract base class).
All LLM providers must implement this protocol.
"""
from abc import ABC, abstractmethod
from typing import Optional
from backend.app.models.schemas import ExtractionResult


class LLMProvider(ABC):
    """Abstract provider interface for all LLM operations."""

    @abstractmethod
    def translate(self, text: str, target_language: str, source_language: str = "en") -> str:
        """Translate text from source_language to target_language."""
        ...

    @abstractmethod
    def back_translate(self, text: str, source_language: str, target_language: str = "en") -> str:
        """Back-translate text from source_language back to target_language (usually English)."""
        ...

    @abstractmethod
    def extract_medications(self, text: str, language: str = "en") -> ExtractionResult:
        """
        Extract structured medication data, appointments, and warnings from text.
        Returns ExtractionResult with medications, appointments, and warnings lists.
        Each item links back to its source_line in the original text.
        """
        ...

    @abstractmethod
    def simplify_text(self, text: str, target_language: str) -> str:
        """
        Return a simplified (~5th-grade reading level) version of text in target_language.
        The LLM is only responsible for simplification — readability scoring is done in code.
        """
        ...
