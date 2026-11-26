import csv
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path

from sentence_transformers import SentenceTransformer

from qdrant_client import QdrantClient
from qdrant_client.models import PointStruct


# ============================================================
# PATHS / SETTINGS
# ============================================================

BASE_DIR = Path(__file__).resolve().parent

QDRANT_PATH = BASE_DIR / "qdrant_db"

LEARNED_CSV = BASE_DIR / "learned.csv"

COLLECTION_NAME = "saathi_responses"

# If a new answer is at least this similar to something already stored,
# do not store it again.
DUPLICATE_SCORE = 0.90


# ============================================================
# LOAD EMBEDDING MODEL + QDRANT
# ============================================================

embedding_model = SentenceTransformer("all-MiniLM-L6-v2")

client = QdrantClient(path=str(QDRANT_PATH))

# Local Qdrant is not built for concurrent access, so guard it.
_lock = threading.Lock()


def _embed(text: str) -> list[float]:
    return embedding_model.encode(
        text,
        normalize_embeddings=True
    ).tolist()


def _build_document(context: str, response: str) -> str:
    # Must match the template used in train.py
    return (
        f"User problem:\n{context}\n\n"
        f"Helpful response:\n{response}"
    ).strip()


# ============================================================
# SEARCH
# ============================================================

def search(text: str, k: int = 3) -> list[dict]:
    """
    Return the top-k stored answers, best first:
        [{"score", "context", "response", "source"}, ...]
    """

    vector = _embed(text)

    with _lock:
        results = client.query_points(
            collection_name=COLLECTION_NAME,
            query=vector,
            limit=k,
            with_payload=True,
        )

    matches = []

    for point in results.points:
        payload = point.payload or {}

        if not payload.get("response"):
            continue

        matches.append(
            {
                "score": point.score,
                "context": payload.get("context", ""),
                "response": payload["response"],
                "source": payload.get("source", "dataset"),
            }
        )

    return matches


# ============================================================
# LEARN (store a new problem -> answer pair)
# ============================================================

def learn(context: str, response: str) -> bool:
    """
    Store a new pair in Qdrant (available immediately) and append it to
    learned.csv (so train.py does not wipe it when the DB is rebuilt).

    Returns True if stored, False if it was a near-duplicate.
    """

    vector = _embed(_build_document(context, response))

    with _lock:

        existing = client.query_points(
            collection_name=COLLECTION_NAME,
            query=vector,
            limit=1,
        )

        if (
            existing.points
            and existing.points[0].score >= DUPLICATE_SCORE
        ):
            return False

        client.upsert(
            collection_name=COLLECTION_NAME,
            points=[
                PointStruct(
                    id=str(uuid.uuid4()),
                    vector=vector,
                    payload={
                        "context": context,
                        "response": response,
                        "source": "learned",
                    },
                )
            ],
        )

        _append_learned_csv(context, response)

    return True


def _append_learned_csv(context: str, response: str) -> None:
    is_new_file = not LEARNED_CSV.exists()

    with open(LEARNED_CSV, "a", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)

        if is_new_file:
            writer.writerow(["Context", "Response", "created_at"])

        writer.writerow(
            [
                context,
                response,
                datetime.now(timezone.utc).isoformat(),
            ]
        )
