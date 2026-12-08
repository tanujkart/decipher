"""
Provider factory — returns the correct LLM provider based on config.
"""
from __future__ import annotations
from functools import lru_cache
from backend.app.core.config import get_settings
from backend.app.providers.base import LLMProvider


@lru_cache(maxsize=1)
def get_provider() -> LLMProvider:
    settings = get_settings()
    mode = settings["llm_provider"].lower()
    api_key = settings["anthropic_api_key"]

    if mode == "live" and api_key:
        from backend.app.providers.anthropic_provider import AnthropicProvider
        return AnthropicProvider()
    elif mode == "watsonx":
        from backend.app.providers.watsonx_stub import WatsonxStubProvider
        return WatsonxStubProvider()
    else:
        # Default: replay (safe for tests, CI, demo without API key)
        from backend.app.providers.replay import ReplayProvider
        return ReplayProvider()
