"""
FastAPI application entrypoint.
"""
from __future__ import annotations
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.core.database import Base, engine
from backend.app.api import submissions, queue, audit, eval_results

BANNER = "Prototype for demonstration. Not clinically validated. Not for patient care."

# Create all tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="decipher",
    description=f"{BANNER}\n\nMedication instruction translation safety verification system.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(submissions.router)
app.include_router(queue.router)
app.include_router(audit.router)
app.include_router(eval_results.router)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "banner": BANNER,
    }
