import os

from dotenv import load_dotenv

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from pydantic import BaseModel

from .predictor import search, learn
from .llm import rewrite_answer, generate_answer


# ============================================================
# ENVIRONMENT / SETTINGS
# ============================================================

load_dotenv()

# Best local match at/above this score -> rewrite the local answer.
LOCAL_MATCH_THRESHOLD = float(os.getenv("LOCAL_MATCH_THRESHOLD", "0.50"))

# If the LLM API fails, a local match at/above this score is returned as-is.
FALLBACK_THRESHOLD = 0.35

HISTORY_MESSAGES = 6


# ============================================================
# FASTAPI APP
# ============================================================

app = FastAPI(
    title="Saathi Backend",
    description="Backend API for Saathi",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# CHAT MODELS
# ============================================================

class ChatItem(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: list[ChatItem] = []


class ChatResponse(BaseModel):
    text: str
    # "crisis" | "local+rewrite" | "llm" | "local" | "fallback"
    source: str | None = None


# ============================================================
# BASIC SAFETY CHECK (first layer only)
# ============================================================

CRISIS_KEYWORDS = [
    "suicide",
    "kill myself",
    "end my life",
    "want to die",
    "wanna die",
    "don't want to live",
    "dont want to live",
    "hurt myself",
    "harm myself",
    "self harm",
    "self-harm",
    "take my life",
]


def is_crisis_message(text: str) -> bool:
    text = text.lower().strip()

    return any(keyword in text for keyword in CRISIS_KEYWORDS)


def crisis_response() -> str:
    return (
        "I'm really sorry you're going through something this painful. "
        "You don't have to face it alone. Please stay with someone you "
        "trust and tell them how you're feeling right now. If you feel "
        "that you may hurt yourself or you're in immediate danger, "
        "please contact emergency services or go to the nearest hospital.\n\n"
        "In India, you can also contact:\n"
        "iCall: 9152987821\n"
        "Vandrevala Foundation: 1860-2662-345 (24/7)"
    )


# ============================================================
# CHAT ENDPOINT
# ============================================================

# Plain `def` (not async): the work is blocking (embedding, Qdrant,
# HTTP call), so FastAPI runs it in a worker thread.

@app.post("/api/chat", response_model=ChatResponse)
def chat_endpoint(request: ChatRequest):

    if not request.messages:
        raise HTTPException(status_code=400, detail="No messages provided")

    user_query = request.messages[-1].content.strip()

    if not user_query:
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    # --------------------------------------------------------
    # 1. SAFETY CHECK (never stored, never sent through the pipeline)
    # --------------------------------------------------------

    if is_crisis_message(user_query):
        return ChatResponse(text=crisis_response(), source="crisis")

    history = [
        {"role": m.role, "content": m.content.strip()}
        for m in request.messages[:-1][-HISTORY_MESSAGES:]
        if m.content.strip()
    ]

    # --------------------------------------------------------
    # 2. LOOK IN LOCAL DATABASE
    # --------------------------------------------------------

    try:
        matches = search(user_query, k=10)
    except Exception as e:
        print("Local search error:", e)
        matches = []

    best_score = matches[0]["score"] if matches else 0.0

    print(f"Best local score: {best_score:.4f}")

    try:

        # ----------------------------------------------------
        # 3a. LOCAL ANSWER FOUND -> REWRITE FOR THIS USER
        # ----------------------------------------------------

        if matches and best_score >= LOCAL_MATCH_THRESHOLD:

            text = rewrite_answer(user_query, history, matches)

            return ChatResponse(text=text, source="local+rewrite")

        # ----------------------------------------------------
        # 3b. NOT FOUND -> ASK THE LLM, THEN LEARN THE ANSWER
        # ----------------------------------------------------

        result = generate_answer(user_query, history, matches)

        if result["safe_to_store"]:
            try:
                stored = learn(
                    context=result["problem_summary"],
                    response=result["response"],
                )
                print("Learned new answer:", stored)
            except Exception as e:
                # Failing to store must never break the reply.
                print("Learn error:", e)

        return ChatResponse(text=result["response"], source="llm")

    except Exception as e:

        # ----------------------------------------------------
        # 4. LLM FAILED -> BEST LOCAL ANSWER OR GENERIC REPLY
        # ----------------------------------------------------

        print("LLM error:", e)

        if matches and best_score >= FALLBACK_THRESHOLD:
            return ChatResponse(text=matches[0]["response"], source="local")

        raise HTTPException(
            status_code=502,
            detail="The AI model could not generate a response. Check the provider configuration and try again.",
        ) from e


# ============================================================
# HEALTH CHECK
# ============================================================

@app.get("/")
def root():
    return {"message": "Saathi backend is running", "status": "online"}


@app.get("/health")
def health():
    return {"status": "healthy"}
