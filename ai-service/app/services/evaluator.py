import json
from anthropic import AsyncAnthropic
from app.config import settings

_client = None


def _get_client() -> AsyncAnthropic:
    global _client
    if _client is None:
        _client = AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)
    return _client


EVAL_TOOL = {
    "name": "evaluate_answer",
    "description": "Evaluate a candidate's answer to an interview question",
    "input_schema": {
        "type": "object",
        "properties": {
            "relevance": {"type": "number", "minimum": 0, "maximum": 10, "description": "How relevant is the answer to the question?"},
            "clarity": {"type": "number", "minimum": 0, "maximum": 10, "description": "How clear and well-structured is the answer?"},
            "depth": {"type": "number", "minimum": 0, "maximum": 10, "description": "How deep and insightful is the answer?"},
            "evidence": {"type": "string", "description": "Specific evidence or examples mentioned by the candidate"},
            "justification": {"type": "string", "description": "Brief justification for the scores given"},
        },
        "required": ["relevance", "clarity", "depth", "evidence", "justification"],
    },
}


async def evaluate_response(
    question_text: str,
    expected_signals: list,
    answer: str,
) -> dict:
    client = _get_client()
    signals_str = "\n".join(f"- {s}" for s in expected_signals) if expected_signals else "None specified"

    prompt = f"""Evaluate this candidate's interview answer.

Question: {question_text}

Expected signals in a strong answer:
{signals_str}

Candidate's answer:
{answer}

Score each dimension from 0 to 10 and provide your justification."""

    try:
        response = await client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=512,
            tools=[EVAL_TOOL],
            tool_choice={"type": "tool", "name": "evaluate_answer"},
            messages=[{"role": "user", "content": prompt}],
        )
        for block in response.content:
            if block.type == "tool_use" and block.name == "evaluate_answer":
                return block.input
    except Exception:
        pass

    return {"relevance": 5.0, "clarity": 5.0, "depth": 5.0, "evidence": "", "justification": "Evaluation unavailable"}
