# decipher

> **Prototype for demonstration. Not clinically validated. Not for patient care.**
> Synthetic data only. No real PHI.

decipher makes translated medication/discharge instructions safer for patients with limited English proficiency. A clinician pastes English discharge/medication text, picks a target language, and the system:

1. Extracts structured medications with an LLM
2. Translates to the target language
3. Back-translates independently for verification
4. Compares in **deterministic code** (no LLM judgment) — detecting dose, unit, frequency, drug, and duration mismatches
5. Flags HIGH/MEDIUM risk segments for human interpreter review
6. Records every decision in a **hash-chained, tamper-evident audit trail**

---

## Architecture

```mermaid
graph TD
    A[Clinician submits English text] --> B[Segment splitter]
    B --> C[LLM: Extract medications]
    C --> D[LLM: Translate to target language]
    D --> E[LLM: Back-translate to English]
    E --> F[LLM: Extract from back-translation]
    F --> G[Deterministic comparison engine]
    G --> H{Risk tier}
    H -->|HIGH / MEDIUM| I[Interpreter review queue]
    H -->|LOW| J[Auto-approved]
    I --> K[Approve / Edit / Reject]
    K --> L[Hash-chained audit trail]
    J --> L
    G --> L
```

---

## Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.11, FastAPI, SQLAlchemy + SQLite |
| Frontend | React 18, Vite, plain CSS modules |
| LLM provider | Anthropic Claude (live) or replay fixtures (default) |
| Test runner | pytest |
| Languages supported | Spanish (es), Vietnamese (vi) |

---

## Setup

### Prerequisites
- Python 3.11+
- Node.js 18+

### Backend

```bash
# Create and activate virtual environment
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r backend/requirements.txt

# Copy and configure environment (optional — replay mode works without an API key)
cp .env.example .env
# Edit .env to set ANTHROPIC_API_KEY if you want live mode
```

### Frontend

```bash
cd frontend
npm install
```

---

## Running the app

### Start the backend

```bash
source .venv/bin/activate
uvicorn backend.app.main:app --reload --port 8000
```

API will be available at http://localhost:8000
Swagger UI: http://localhost:8000/docs

### Start the frontend (development)

```bash
cd frontend
npm run dev
# Open http://localhost:5173
```

### Build the frontend (production)

```bash
cd frontend
npm run build
# Output in frontend/dist/
```

---

## Running tests

```bash
source .venv/bin/activate
python -m pytest backend/tests/ -v
```

Expected: 42 tests, all passing.

---

## Running the evaluation harness

```bash
source .venv/bin/activate

# Deterministic replay mode (no API key required)
python -m eval.run --provider replay

# Live mode (requires ANTHROPIC_API_KEY in environment)
python -m eval.run --provider live
```

Results are written to:
- `eval/results/latest.json`
- `eval/results/latest.md`

The `/eval/latest` API endpoint serves the latest results to the frontend dashboard.

---

## API Reference

| Method | Path | Description |
|---|---|---|
| GET | /health | Health check |
| POST | /submissions | Submit text for translation + safety check |
| GET | /submissions/{id} | Get submission with segments |
| GET | /queue | List segments pending interpreter review |
| POST | /segments/{id}/approve | Approve a segment |
| POST | /segments/{id}/edit | Edit translation and re-verify |
| POST | /segments/{id}/reject | Reject a segment with reason |
| GET | /audit | List audit trail entries |
| GET | /audit/verify | Verify hash chain integrity |
| GET | /eval/latest | Get latest evaluation results |

---

## LLM Provider Modes

| Mode | How to enable | Description |
|---|---|---|
| `replay` (default) | `LLM_PROVIDER=replay` or no key | Uses cached fixtures from `eval/replay_cache/`. Deterministic. |
| `live` | `LLM_PROVIDER=live` + `ANTHROPIC_API_KEY=...` | Makes live Anthropic Claude API calls. Writes to replay cache automatically. |
| `watsonx` | `LLM_PROVIDER=watsonx` | Stub only — raises `NotImplementedError`. See `backend/app/providers/watsonx_stub.py`. |

---

## Key design decisions

- **Deterministic comparison**: All mismatch detection uses pure Python code (normalization + comparison). The LLM is only used for translation and extraction, never for safety judgments.
- **High-alert drug list**: warfarin, insulin, digoxin, opioids, methotrexate are always flagged as HIGH risk regardless of translation quality.
- **Hash-chained audit trail**: Each audit entry contains `SHA-256(prev_hash + content)`. `GET /audit/verify` recomputes the entire chain.
- **Replay cache**: Every LLM call is cached by SHA-256 of `method:lang_pair:input`. Hand-authored fixtures ensure tests run without API access.

---

## Project structure

```
decipher_IBM/
├── backend/
│   ├── app/
│   │   ├── api/           # FastAPI route handlers
│   │   ├── core/          # Config, database setup
│   │   ├── models/        # SQLAlchemy ORM + Pydantic schemas
│   │   ├── pipeline/      # Comparison, normalization, risk, audit, orchestrator
│   │   └── providers/     # Anthropic, replay, watsonx stub, extraction parser
│   ├── tests/             # pytest tests
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── pages/         # Submit, Result, Queue, Audit, Eval screens
│       └── api/           # fetch client
├── eval/
│   ├── dataset/           # 40 synthetic seed instructions
│   ├── replay_cache/      # Cached LLM fixtures (committed to git)
│   ├── results/           # latest.json, latest.md
│   └── run.py             # Eval CLI
└── docs/
    ├── ASSUMPTIONS.md
    ├── BOB_LOG.md
    └── KNOWN_ISSUES.md
```
