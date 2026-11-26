"""Local inference for Saathi's supplied emotion and crisis classifiers."""

from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path


MODEL_ROOT = Path(os.getenv("SAATHI_EMOTIONAL_MODELS_PATH", r"D:\emotional_ai_system\saved_models"))


@lru_cache(maxsize=1)
def _models():
    import torch
    from transformers import AutoModelForSequenceClassification, AutoTokenizer

    emotion_dir = MODEL_ROOT / "emotion_tracker"
    crisis_dir = MODEL_ROOT / "crisis_classifier"
    if not emotion_dir.is_dir() or not crisis_dir.is_dir():
        raise RuntimeError(f"Saved emotional models were not found in {MODEL_ROOT}")
    emotion_tokenizer = AutoTokenizer.from_pretrained(emotion_dir, local_files_only=True)
    emotion_model = AutoModelForSequenceClassification.from_pretrained(emotion_dir, local_files_only=True)
    crisis_tokenizer = AutoTokenizer.from_pretrained(crisis_dir, local_files_only=True)
    crisis_model = AutoModelForSequenceClassification.from_pretrained(crisis_dir, local_files_only=True)
    emotion_model.eval(); crisis_model.eval()
    return torch, emotion_tokenizer, emotion_model, crisis_tokenizer, crisis_model


def analyse_text(text: str, mood_value: int | None = None) -> dict:
    """Return model-derived, non-diagnostic safety and stage information."""
    torch, emotion_tokenizer, emotion_model, crisis_tokenizer, crisis_model = _models()
    with torch.no_grad():
        emotion_inputs = emotion_tokenizer(text, return_tensors="pt", truncation=True, max_length=512)
        emotion_scores = torch.sigmoid(emotion_model(**emotion_inputs).logits[0]).tolist()
        crisis_inputs = crisis_tokenizer(text, return_tensors="pt", truncation=True, max_length=512)
        crisis_scores = torch.softmax(crisis_model(**crisis_inputs).logits[0], dim=-1).tolist()

    labels = emotion_model.config.id2label
    emotions = sorted(
        [{"label": str(labels.get(index, f"label_{index}")), "score": round(float(score), 4)} for index, score in enumerate(emotion_scores)],
        key=lambda entry: entry["score"], reverse=True,
    )[:3]
    # The supplied crisis model has no semantic id2label mapping. By convention
    # its trained positive class is index 1; this is configurable for retraining.
    positive_index = int(os.getenv("SAATHI_CRISIS_POSITIVE_LABEL", "1"))
    crisis_score = float(crisis_scores[positive_index]) if positive_index < len(crisis_scores) else 0.0
    crisis = crisis_score >= float(os.getenv("SAATHI_CRISIS_THRESHOLD", "0.65"))
    distress = max((item["score"] for item in emotions if item["label"] in {"sadness", "grief", "fear", "nervousness", "remorse", "disappointment"}), default=0.0)

    if crisis:
        stage = "Psychologist support now"
    elif distress >= 0.70 or (mood_value is not None and mood_value <= 1):
        stage = "Psychologist support"
    elif distress >= 0.45 or (mood_value is not None and mood_value <= 2):
        stage = "Trained volunteer"
    elif distress >= 0.25:
        stage = "Peer community"
    else:
        stage = "AI companion"
    return {"emotions": emotions, "crisis_score": round(crisis_score, 4), "crisis": crisis, "recommended_stage": stage}
