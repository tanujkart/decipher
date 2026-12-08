"""
Application configuration loaded from environment variables.
"""
import os
from functools import lru_cache

SUPPORTED_LANGUAGES = {
    "es": "Spanish",
    "vi": "Vietnamese",
}

# High-alert medications — always HIGH risk regardless of match status
HIGH_ALERT_DRUGS = {
    "warfarin",
    "coumadin",
    "insulin",
    "humalog",
    "novolog",
    "lantus",
    "levemir",
    "toujeo",
    "basaglar",
    "digoxin",
    "lanoxin",
    "oxycodone",
    "hydrocodone",
    "morphine",
    "fentanyl",
    "codeine",
    "tramadol",
    "oxycontin",
    "vicodin",
    "percocet",
    "methotrexate",
    "mtx",
}

# Brand -> generic synonym map (editable)
DRUG_SYNONYMS: dict[str, str] = {
    "coumadin": "warfarin",
    "humalog": "insulin",
    "novolog": "insulin",
    "lantus": "insulin",
    "levemir": "insulin",
    "toujeo": "insulin",
    "basaglar": "insulin",
    "lanoxin": "digoxin",
    "oxycontin": "oxycodone",
    "vicodin": "hydrocodone",
    "percocet": "oxycodone",
    "tylenol": "acetaminophen",
    "advil": "ibuprofen",
    "motrin": "ibuprofen",
    "aleve": "naproxen",
    "prilosec": "omeprazole",
    "nexium": "esomeprazole",
    "lipitor": "atorvastatin",
    "zocor": "simvastatin",
    "crestor": "rosuvastatin",
    "glucophage": "metformin",
    "zithromax": "azithromycin",
    "augmentin": "amoxicillin-clavulanate",
}

# Confidence threshold below which MEDIUM risk is flagged
CONFIDENCE_THRESHOLD = 0.80


@lru_cache(maxsize=1)
def get_settings() -> dict:
    return {
        "database_url": os.getenv("DATABASE_URL", "sqlite:///./decipher.db"),
        "anthropic_api_key": os.getenv("ANTHROPIC_API_KEY", ""),
        "llm_model": os.getenv("LLM_MODEL", "claude-sonnet-4-5"),
        "llm_provider": os.getenv("LLM_PROVIDER", "replay"),
        "log_level": os.getenv("LOG_LEVEL", "INFO"),
    }
