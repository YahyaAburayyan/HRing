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
