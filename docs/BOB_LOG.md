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
