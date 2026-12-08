"""
Security test: ensure no API keys are present in eval/replay_cache/.
"""
import re
from pathlib import Path

REPLAY_CACHE_DIR = Path(__file__).parent.parent.parent / "eval" / "replay_cache"

# Pattern for common API key formats
API_KEY_PATTERNS = [
    re.compile(r'sk-ant-[a-zA-Z0-9\-_]{20,}'),  # Anthropic
    re.compile(r'sk-[a-zA-Z0-9]{20,}'),           # OpenAI style
    re.compile(r'[A-Za-z0-9]{32,64}'),             # Generic long token (> 32 chars alphanum only)
]

# More specific: exact anthropic key format
ANTHROPIC_KEY_RE = re.compile(r'sk-ant-api03-[a-zA-Z0-9\-_]{80,}')


def test_no_api_keys_in_replay_cache():
    """Fail if any replay cache file contains what looks like an API key."""
    if not REPLAY_CACHE_DIR.exists():
        return  # No cache = no issue

    violations = []
    for path in REPLAY_CACHE_DIR.glob("*.json"):
        content = path.read_text()
        if ANTHROPIC_KEY_RE.search(content):
            violations.append(f"{path.name}: contains Anthropic API key pattern")
        # Check for sk- prefixed keys over 40 chars
        for m in re.finditer(r'"sk-[a-zA-Z0-9\-_]{40,}"', content):
            violations.append(f"{path.name}: contains API key-like string: {m.group()[:20]}...")

    assert violations == [], "API key-like strings found in replay cache:\n" + "\n".join(violations)
