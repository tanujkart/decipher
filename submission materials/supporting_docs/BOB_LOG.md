# BOB_LOG.md — Evidence of AI-assisted development

## M0 — Scaffolding (2026-12-08)

### Generated
- Directory structure: `backend/`, `frontend/`, `eval/`, `docs/`
- `.gitignore`, `.bobignore`, `.env.example`
- `backend/app/core/config.py` — settings, HIGH_ALERT_DRUGS, DRUG_SYNONYMS, SUPPORTED_LANGUAGES
- `backend/app/core/database.py` — SQLAlchemy engine + session factory
- `backend/app/models/db_models.py` — Submission, Segment, AuditEntry ORM models
- `backend/app/models/schemas.py` — Pydantic schemas (MedicationExtraction, ExtractionResult, Mismatch, etc.)
- `backend/app/providers/base.py` — LLMProvider abstract base class
- `backend/requirements.txt`
- `docs/ASSUMPTIONS.md`

### Reviewed / Decisions
- Chose SQLite for simplicity in this prototype
- Confirmed LLM_MODEL default corrected to `claude-sonnet-4-5`
- Hash-chained audit trail designed in schema from day 0

### Bugs caught
- None in M0 (scaffolding only)

## M1 — Normalization + TDD tests (2026-12-08)

### Generated
- `backend/app/pipeline/normalization.py` — unit canonicalization, number word parsing, frequency normalization, drug name normalization
- `backend/app/pipeline/comparison.py` — deterministic medication comparison, mismatch detection
- `backend/tests/test_normalization.py` — 31 unit tests written first (TDD), all passing

### Reviewed / Decisions
- Added drug-swap detection (1 missing + 1 extra → DRUG_MISMATCH) after test `test_compare_drug_mismatch` failed
- 5% numeric tolerance for dose comparison (e.g., floating point rounding)

### Bugs caught
- `test_compare_drug_mismatch`: initial comparison logic produced MISSING + EXTRA instead of DRUG_MISMATCH. Fixed by collapsing 1-missing + 1-extra into DRUG_MISMATCH.

## M2 — Providers (2026-12-08)

### Generated
- `backend/app/providers/anthropic_provider.py` — live Anthropic Claude provider with cache write-through
- `backend/app/providers/replay.py` — replay provider from JSON fixtures
- `backend/app/providers/watsonx_stub.py` — clearly marked stub with NotImplementedError
- `backend/app/providers/extraction.py` — JSON parser + schema validator + field normalization
- `backend/app/providers/factory.py` — provider factory (env-based selection)
- `backend/tests/test_security.py` — anti-secret test for replay_cache/
- 24 hand-authored replay fixtures for 3 demo samples

### Bugs caught
- None in M2

## M3–M5 — Pipeline + API + Audit (2026-12-08)

### Generated
- `backend/app/pipeline/orchestrator.py` — 7-step pipeline per segment
- `backend/app/pipeline/risk.py` — deterministic risk tier assignment
- `backend/app/pipeline/audit.py` — SHA-256 hash-chained audit log
- `backend/app/api/submissions.py` — POST /submissions, GET /submissions/{id}
- `backend/app/api/queue.py` — GET /queue, POST approve/edit/reject
- `backend/app/api/audit.py` — GET /audit, GET /audit/verify
- `backend/app/main.py` — FastAPI app with CORS, all routes registered
- `backend/tests/test_api.py` — 10 integration tests

### Bugs caught
- `IndexError` in `run_pipeline` — was doing a redundant DB query to build translated_text. Fixed by tracking translations in a list during the loop.

## M6 — Eval harness (2026-12-08)

### Generated
- `eval/dataset/seed_instructions.json` — 40 synthetic English medication passages with ground truth
- `eval/run.py` — CLI with error injection, baseline comparison, Levenshtein similarity baseline
- `eval/results/latest.json` and `latest.md` — eval results
- 277 additional replay fixtures for all 40 dataset items

### Results (replay mode)
- Overall detection rate: 98.4%
- False positive rate: 0.0%
- Baseline (similarity) detection: 20.0%

### Bugs caught
- None in M6

## M7 — React Frontend (2026-12-08)

### Generated
- `frontend/src/App.jsx` — navigation with 5 tabs
- `frontend/src/pages/SubmitPage.jsx` — text input, language selector, 3 load-sample buttons
- `frontend/src/pages/ResultPage.jsx` — side-by-side English/translation, medication table with mismatch highlighting
- `frontend/src/pages/QueuePage.jsx` — interpreter queue with approve/edit/reject
- `frontend/src/pages/AuditPage.jsx` — audit log with verify-integrity button
- `frontend/src/pages/EvalPage.jsx` — detection rate dashboard with baseline comparison bars
- `frontend/src/api/client.js` — fetch client wired to backend API

### Build result
- `npm run build` — ✓ built in 492ms, no errors

### Bugs caught
- None in M7

## M8 — Docs (2026-12-08)

### Generated
- `README.md` — full setup, run commands, architecture Mermaid diagram, API reference
- `docs/KNOWN_ISSUES.md` — 4 documented known issues with status
- `docs/ASSUMPTIONS.md` — autonomous decisions logged throughout build
