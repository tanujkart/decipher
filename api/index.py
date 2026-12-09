"""
Vercel entrypoint: wraps the existing FastAPI app without changing it.
Vercel's filesystem is read-only except /tmp, so the bundled demo database
is copied there on cold start. Replay mode serves cached LLM responses.
Data written here is temporary and resets when the instance restarts.
"""
import os
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

DB_PATH = "/tmp/decipher.db"
SEED_DB = ROOT / "decipher.db"
if not os.path.exists(DB_PATH) and SEED_DB.exists():
    shutil.copy(SEED_DB, DB_PATH)

os.environ.setdefault("DATABASE_URL", f"sqlite:///{DB_PATH}")
os.environ.setdefault("LLM_PROVIDER", "replay")

from backend.app.main import app  # noqa: E402,F401
