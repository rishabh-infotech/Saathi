"""
Rebuild the Qdrant database from:
    - train.csv    (original dataset)
    - learned.csv  (answers Saathi learned from users, if it exists)

Run this with the API server STOPPED (local Qdrant allows one process).
    python files/train.py
"""

import pandas as pd

from pathlib import Path

from sentence_transformers import SentenceTransformer

from qdrant_client import QdrantClient
from qdrant_client.models import (
    Distance,
    VectorParams,
    PointStruct
)


# ============================================================
# PATHS
# ============================================================

BASE_DIR = Path(__file__).resolve().parent

CSV_PATH = BASE_DIR / "train.csv"
if not CSV_PATH.exists():
    CSV_PATH = BASE_DIR.parent / "src" / "components" / "chat" / "train.csv"

LEARNED_CSV_PATH = BASE_DIR / "learned.csv"

QDRANT_PATH = BASE_DIR / "qdrant_db"

COLLECTION_NAME = "saathi_responses"


# ============================================================
# 1. LOAD DATASET(S)
# ============================================================

print("Loading dataset...")

df = pd.read_csv(CSV_PATH)[["Context", "Response"]]
df["source"] = "dataset"

if LEARNED_CSV_PATH.exists():
    learned = pd.read_csv(LEARNED_CSV_PATH)[["Context", "Response"]]
    learned["source"] = "learned"

    print("Learned answers found:", len(learned))

    df = pd.concat([df, learned], ignore_index=True)

df = df.dropna(subset=["Context", "Response"])

df["Context"] = df["Context"].astype(str)
df["Response"] = df["Response"].astype(str)

df = df.reset_index(drop=True)

print("Dataset size:", len(df))


# ============================================================
# 2. CREATE DOCUMENTS
# ============================================================

documents = [
    (
        f"User problem:\n{row['Context']}\n\n"
        f"Helpful response:\n{row['Response']}"
    ).strip()
    for _, row in df.iterrows()
]

print("Documents created:", len(documents))


# ============================================================
# 3. EMBEDDINGS
# ============================================================

print("\nLoading embedding model...")

embedding_model = SentenceTransformer("all-MiniLM-L6-v2")

print("\nCreating embeddings...")

embeddings = embedding_model.encode(
    documents,
    show_progress_bar=True,
    normalize_embeddings=True
)

print("Embedding shape:", embeddings.shape)


# ============================================================
# 4. CREATE COLLECTION
# ============================================================

print("\nCreating Qdrant database...")

client = QdrantClient(path=str(QDRANT_PATH))

if client.collection_exists(COLLECTION_NAME):
    print("Deleting existing collection...")
    client.delete_collection(collection_name=COLLECTION_NAME)

client.create_collection(
    collection_name=COLLECTION_NAME,
    vectors_config=VectorParams(
        size=embeddings.shape[1],
        distance=Distance.COSINE
    )
)


# ============================================================
# 5. STORE VECTORS
# ============================================================

points = [
    PointStruct(
        id=i,
        vector=embedding.tolist(),
        payload={
            "context": df.iloc[i]["Context"],
            "response": df.iloc[i]["Response"],
            "source": df.iloc[i]["source"],
        }
    )
    for i, embedding in enumerate(embeddings)
]

BATCH_SIZE = 100

for i in range(0, len(points), BATCH_SIZE):

    client.upsert(
        collection_name=COLLECTION_NAME,
        points=points[i:i + BATCH_SIZE]
    )

    print(f"Stored {min(i + BATCH_SIZE, len(points))}/{len(points)}")


print("\n==========================================")
print("Saathi RAG database created successfully!")
print("==========================================")

print("Collection:", COLLECTION_NAME)
print("Documents:", len(documents))
print("Vector size:", embeddings.shape[1])
print("Database:", QDRANT_PATH)

client.close()
