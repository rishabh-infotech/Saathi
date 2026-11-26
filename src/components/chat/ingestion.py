import pandas as pd
from dotenv import load_dotenv
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_openai import OpenAIEmbeddings


load_dotenv()

# 1. Load CSV
df = pd.read_csv("src/components/chat/train.csv")
df = df.fillna("")

# 2. Convert to text
texts = []

for _, row in df.iterrows():
    context = row["Context"]
    response = row["Response"]

    combined = f"""
User problem: {context}

Helpful response: {response}
"""
    texts.append(combined)

print(f"Total rows: {len(texts)}")

# 3. Chunking
splitter = RecursiveCharacterTextSplitter(
    chunk_size=500,
    chunk_overlap=50
)

chunks = splitter.create_documents(texts)

print(f"Total chunks: {len(chunks)}")

# 4. Embeddings
embedding_model = OpenAIEmbeddings(
    model="text-embedding-3-small"
)




#   LOCAL database creation
client = QdrantClient(path="qdrant_db")

#  collection creation
if not client.collection_exists("mental_health"):
    client.create_collection(
        collection_name="mental_health",
        vectors_config=VectorParams(size=1536, distance=Distance.COSINE),
    )

#  Prepare data
texts_only = [doc.page_content for doc in chunks]
embeddings = embedding_model.embed_documents(texts_only)

#  Upload to Qdrant
client.upload_collection(
    collection_name="mental_health",
    vectors=embeddings,
    payload=[{"page_content": t} for t in texts_only],
)

client.close()
print("Embeddings stored successfully!")