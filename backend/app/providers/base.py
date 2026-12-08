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
        Extract structured medication data from text.
        Returns ExtractionResult with a list of MedicationExtraction objects.
        """
        ...
