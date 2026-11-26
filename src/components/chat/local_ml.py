"""Local semantic retrieval for the uploaded Saathi companion model.

The model files are kept in ``backend-cmp/backend/ml`` so they stay separate
from the API code. Loading is lazy: a missing optional ML dependency does not
prevent authentication, calls, or the rest of the application from starting.
"""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import TypedDict


MODEL_NAME = "all-MiniLM-L6-v2"
COLLECTION_NAME = "saathi_responses"
MODEL_DATA_PATH = Path(__file__).resolve().parents[3] / "backend-cmp" / "backend" / "ml" / "qdrant_db"
MINIMUM_CONFIDENCE = 0.35


class RetrievedResponse(TypedDict):
    text: str
    confidence: float


class LocalModelUnavailable(RuntimeError):
    """Raised only when the optional local retrieval stack is unavailable."""


@lru_cache(maxsize=1)
def _services():
    if not MODEL_DATA_PATH.exists():
        raise LocalModelUnavailable(f"Local model data was not found at {MODEL_DATA_PATH}")
    try:
        from qdrant_client import QdrantClient
        from sentence_transformers import SentenceTransformer
    except ImportError as exc:
        raise LocalModelUnavailable(
            "Local ML dependencies are missing. Run pip install -r requirements.txt."
        ) from exc

    client = QdrantClient(path=str(MODEL_DATA_PATH))
    if not client.collection_exists(COLLECTION_NAME):
        raise LocalModelUnavailable("The uploaded model collection is unavailable.")
    # The model is downloaded during setup and then loaded from the local Hugging
    # Face cache. This keeps companion requests fast and available without an
    # internet connection.
    return SentenceTransformer(MODEL_NAME, local_files_only=True), client


def retrieve_response(text: str) -> RetrievedResponse | None:
    """Return the best trusted-enough response from the uploaded model."""
    model, client = _services()
    embedding = model.encode(text, normalize_embeddings=True).tolist()
    results = client.query_points(
        collection_name=COLLECTION_NAME,
        query=embedding,
        limit=1,
        with_payload=True,
    )
    if not results.points:
        return None

    best = results.points[0]
    response = str((best.payload or {}).get("response") or "").strip()
    if not response or best.score < MINIMUM_CONFIDENCE:
        return None
    return {"text": response, "confidence": float(best.score)}
