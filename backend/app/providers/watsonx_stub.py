"""
watsonx.ai stub provider — clearly marked optional.
Raises NotImplementedError if called without proper configuration.
This is a stub for future IBM watsonx.ai integration.
"""
from __future__ import annotations
from backend.app.providers.base import LLMProvider
from backend.app.models.schemas import ExtractionResult


class WatsonxStubProvider(LLMProvider):
    """
    STUB: watsonx.ai provider — NOT IMPLEMENTED.
    
    To implement: replace NotImplementedError with real watsonx.ai API calls
    using ibm-watsonx-ai SDK. Set environment variables:
        WATSONX_API_KEY, WATSONX_PROJECT_ID, WATSONX_URL
    """

    def translate(self, text: str, target_language: str, source_language: str = "en") -> str:
        raise NotImplementedError(
            "watsonx.ai provider stub: translate() not implemented. "
            "Use ANTHROPIC or REPLAY provider instead."
        )

    def back_translate(self, text: str, source_language: str, target_language: str = "en") -> str:
        raise NotImplementedError(
            "watsonx.ai provider stub: back_translate() not implemented. "
            "Use ANTHROPIC or REPLAY provider instead."
        )

    def extract_medications(self, text: str, language: str = "en") -> ExtractionResult:
        raise NotImplementedError(
            "watsonx.ai provider stub: extract_medications() not implemented. "
            "Use ANTHROPIC or REPLAY provider instead."
        )

    def simplify_text(self, text: str, target_language: str) -> str:
        raise NotImplementedError(
            "watsonx.ai provider stub: simplify_text() not implemented. "
            "Use ANTHROPIC or REPLAY provider instead."
        )
