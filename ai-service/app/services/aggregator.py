from statistics import mean
from app.scoring.config import (
    WEIGHT_TECHNICAL,
    WEIGHT_COMMUNICATION,
    WEIGHT_EXPERIENCE,
    TECHNICAL_TYPES,
    BEHAVIORAL_TYPES,
)


def aggregate_scores(evaluations_data: list[dict]) -> dict:
    """
    Pure Python aggregation — no LLM call.
    evaluations_data: list of {"question": Question, "eval": {relevance, clarity, depth, ...}}
    """
    if not evaluations_data:
        return {
            "technical_score": 0.0,
            "communication_score": 0.0,
            "experience_score": 0.0,
            "overall_score": 0.0,
        }

    technical_depths = [
        item["eval"]["depth"]
        for item in evaluations_data
        if item["question"].type in TECHNICAL_TYPES
    ]
    clarity_all = [item["eval"]["clarity"] for item in evaluations_data]
    behavioral_relevances = [
        item["eval"]["relevance"]
        for item in evaluations_data
        if item["question"].type in BEHAVIORAL_TYPES
    ]

    technical_score = mean(technical_depths) if technical_depths else mean(
        item["eval"]["depth"] for item in evaluations_data
    )
    communication_score = mean(clarity_all)
    experience_score = mean(behavioral_relevances) if behavioral_relevances else mean(
        item["eval"]["relevance"] for item in evaluations_data
    )

    overall = (
        WEIGHT_TECHNICAL * technical_score
        + WEIGHT_COMMUNICATION * communication_score
        + WEIGHT_EXPERIENCE * experience_score
    )

    return {
        "technical_score": round(technical_score, 2),
        "communication_score": round(communication_score, 2),
        "experience_score": round(experience_score, 2),
        "overall_score": round(overall, 2),
    }


def generate_summary(evaluations_data: list[dict], scores: dict) -> dict:
    overall = scores["overall_score"]
    technical = scores["technical_score"]
    communication = scores["communication_score"]
    experience = scores["experience_score"]

    level = "Strong" if overall >= 7 else "Moderate" if overall >= 5 else "Weak"
    parts = [f"{level} candidate ({overall:.1f}/10)."]

    if technical >= 7:
        parts.append("Strong technical depth.")
    elif technical < 5:
        parts.append("Limited technical depth.")
    else:
        parts.append("Technical depth is adequate.")

    if communication >= 7:
        parts.append("Clear communication.")
    elif communication < 5:
        parts.append("Communication needs improvement.")

    if experience >= 7:
        parts.append("Strong practical experience.")
    elif experience < 5:
        parts.append("Limited experience examples.")

    summary = " ".join(parts)

    strengths = []
    for item in evaluations_data:
        if len(strengths) >= 3:
            break
        e = item["eval"]
        q = item["question"]
        if e.get("depth", 0) >= 7.5 and e.get("evidence", ""):
            strengths.append(f"{q.text[:70]}... — {e['evidence'][:100]}")

    weaknesses = []
    for item in evaluations_data:
        if len(weaknesses) >= 2:
            break
        e = item["eval"]
        q = item["question"]
        if e.get("relevance", 10) < 5:
            weaknesses.append(f"Weak answer to: '{q.text[:80]}...'")

    return {"summary": summary, "strengths": strengths, "weaknesses": weaknesses}
