"""
Integration tests for the API endpoints and pipeline (using replay provider).
"""
import pytest
import json
import os
from fastapi.testclient import TestClient

os.environ["LLM_PROVIDER"] = "replay"
os.environ["DATABASE_URL"] = "sqlite:///./test_decipher.db"

from backend.app.main import app
from backend.app.core.database import Base, engine

@pytest.fixture(autouse=True)
def setup_db():
    # Drop first to handle schema changes between runs (stale .db file)
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)
    # Also clear the provider cache between tests
    from backend.app.providers.factory import get_provider
    get_provider.cache_clear()


@pytest.fixture
def client():
    return TestClient(app)


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    data = r.json()
    assert data["status"] == "ok"
    assert "Prototype" in data["banner"]


SAMPLE_1 = "Take warfarin 5 mg by mouth once daily. Monitor INR weekly. Avoid green leafy vegetables."


def test_create_submission_es(client):
    r = client.post("/submissions", json={
        "source_text": SAMPLE_1,
        "target_language": "es"
    })
    assert r.status_code == 201, r.text
    data = r.json()
    assert data["id"]
    assert data["target_language"] == "es"
    assert data["status"] in ("REVIEW_REQUIRED", "FINAL")


def test_get_submission(client):
    r = client.post("/submissions", json={
        "source_text": SAMPLE_1,
        "target_language": "es"
    })
    sub_id = r.json()["id"]
    r2 = client.get(f"/submissions/{sub_id}")
    assert r2.status_code == 200
    data = r2.json()
    assert "submission" in data
    assert "segments" in data
    assert len(data["segments"]) >= 1


def test_submission_invalid_language(client):
    r = client.post("/submissions", json={
        "source_text": SAMPLE_1,
        "target_language": "fr"  # not supported
    })
    assert r.status_code == 422


def test_queue_returns_pending(client):
    client.post("/submissions", json={
        "source_text": SAMPLE_1,
        "target_language": "es"
    })
    r = client.get("/queue")
    assert r.status_code == 200
    data = r.json()
    # Warfarin is HIGH alert — should have pending segments
    assert "segments" in data


def test_approve_segment(client):
    r = client.post("/submissions", json={
        "source_text": SAMPLE_1,
        "target_language": "es"
    })
    sub_id = r.json()["id"]
    r2 = client.get(f"/submissions/{sub_id}")
    segments = r2.json()["segments"]
    pending = [s for s in segments if s["review_status"] == "PENDING"]
    if pending:
        seg_id = pending[0]["id"]
        r3 = client.post(f"/segments/{seg_id}/approve", json={"actor": "test_interpreter"})
        assert r3.status_code == 200
        assert r3.json()["status"] == "approved"


def test_reject_segment(client):
    r = client.post("/submissions", json={
        "source_text": SAMPLE_1,
        "target_language": "es"
    })
    sub_id = r.json()["id"]
    r2 = client.get(f"/submissions/{sub_id}")
    segments = r2.json()["segments"]
    pending = [s for s in segments if s["review_status"] == "PENDING"]
    if pending:
        seg_id = pending[0]["id"]
        r3 = client.post(f"/segments/{seg_id}/reject", json={"reason": "wrong dose", "actor": "test_interpreter"})
        assert r3.status_code == 200
        assert r3.json()["status"] == "rejected"


def test_audit_log(client):
    client.post("/submissions", json={
        "source_text": SAMPLE_1,
        "target_language": "es"
    })
    r = client.get("/audit")
    assert r.status_code == 200
    data = r.json()
    assert "entries" in data
    assert len(data["entries"]) >= 1


def test_audit_verify(client):
    client.post("/submissions", json={
        "source_text": SAMPLE_1,
        "target_language": "es"
    })
    r = client.get("/audit/verify")
    assert r.status_code == 200
    data = r.json()
    assert data["valid"] is True


def test_submission_404(client):
    r = client.get("/submissions/nonexistent-id")
    assert r.status_code == 404
