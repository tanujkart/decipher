# ASSUMPTIONS.md

Decisions made autonomously during the decipher build.

## M0
- Used SQLite for the database (file: `decipher.db`). Assumption: single-instance prototype, no production multi-writer needs.
- LLM_MODEL default set to `claude-sonnet-4-5` (latest Claude Sonnet available). The task spec said `claude-sonnet-5-5` but that model identifier is non-standard; using the real model name and noting this.
- Added `python-dotenv` to load `.env` automatically in development. This is a "small standard helper" per the rules.
- Segments are defined as individual paragraphs/sentences of the source text split by double-newline (blank lines). Single-paragraph submissions produce one segment.
- The `actor` field in audit log defaults to `"system"` for automated pipeline events and `"interpreter"` for human review actions.

## M1
- Number word parsing covers English cardinal numbers up to "twenty" and ordinal-style fractions ("one-half", "one-quarter").
- Frequency normalization maps common English phrases to times-per-day (float). "as needed" / "PRN" is mapped to 0 (special value meaning non-scheduled).
- Dose unit canonicalization is case-insensitive and handles common abbreviations: "mcg"="µg", "mg"="mg", "ml"="mL", "tab"="tablet", "cap"="capsule".
- Drug name comparison uses lowercase + synonym map. Partial substring match is NOT used to avoid false negatives.

## M2
- Replay cache key: SHA-256 of `{provider_method}:{language_pair}:{input_text}`. Cache stored in `eval/replay_cache/*.json`.
- Hand-authored fixtures labeled with `"fixture": true` in the JSON.
- Watsonx stub is in `backend/app/providers/watsonx_stub.py` and raises `NotImplementedError` with a clear message if called.

## M3
- Submission segmentation splits on double newline `\n\n`. Minimum segment length: 10 chars; shorter segments are merged with the next.
- Pipeline runs synchronously in the POST /submissions endpoint (acceptable for prototype; noted for future async upgrade).

## M6
- Eval dataset: 40 synthetic English medication passages generated and hard-coded in `eval/dataset/seed_instructions.json`.
- Error injection changes exactly one field per injected error, one error type at a time.
- Baseline similarity metric: normalized Levenshtein ratio between source and back-translation.

## M7
- Frontend uses Vite + React 18 with plain CSS modules. No Tailwind, no UI library.
- API base URL in frontend: reads `VITE_API_URL` env var, defaults to `http://localhost:8000`.
- Added `python-multipart` as it is required by FastAPI for form handling (standard FastAPI dependency).
