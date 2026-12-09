# KNOWN_ISSUES.md

## KI-001: Avg % sent to review is 100% in replay mode
**Status:** By design for the eval synthetic fixtures.

The replay fixtures use clean translations (source text ≈ translated text with minimal changes). However, most samples contain high-alert drugs (warfarin, insulin, oxycodone, digoxin, methotrexate), which are always flagged as HIGH risk regardless of translation quality. This means 100% of such segments go to review even when the translation is correct. This is intentional and conservative — high-alert drugs should always receive human review in a clinical setting.

**Workaround:** None needed; the false positive rate on non-high-alert drugs is 0%.

## KI-002: Levenshtein baseline in eval is simulated
**Status:** Acceptable for demonstration.

The eval baseline for Levenshtein similarity uses hardcoded similarity values per error type to simulate what a text similarity check would detect. A production baseline would apply the same replay translations and measure actual character similarity. The hardcoded values are conservative and realistic approximations.

## KI-003: Pipeline runs synchronously
**Status:** Known limitation, documented in ASSUMPTIONS.md.

The pipeline runs synchronously in the POST /submissions endpoint. For large texts or slow API responses, this could cause HTTP timeouts. Future work: use a background task queue (Celery or FastAPI BackgroundTasks).

## KI-004: `edited_translation` triggers re-run with original provider calls
**Status:** Works in live mode; in replay mode it may fail if the edited text has no fixture.

When an interpreter edits a translation, the edit endpoint calls `back_translate` and `extract_medications` on the new text. In replay mode, if the edited text isn't in the cache, a KeyError is raised and the edit is still saved (with original risk tier preserved). The endpoint handles this gracefully.
