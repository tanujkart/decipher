"""
Eval results endpoint.
GET /eval/latest — return the latest eval results
"""
from __future__ import annotations
import json
from pathlib import Path
from fastapi import APIRouter, HTTPException

router = APIRouter()

RESULTS_DIR = Path(__file__).parent.parent.parent.parent / "eval" / "results"


@router.get("/eval/latest")
def get_eval_latest():
    """Return the latest evaluation results."""
    latest_json = RESULTS_DIR / "latest.json"
    if not latest_json.exists():
        raise HTTPException(status_code=404, detail="No eval results found. Run: python -m eval.run --provider replay")
    with open(latest_json) as f:
        return json.load(f)
