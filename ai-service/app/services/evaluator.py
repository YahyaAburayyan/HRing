from app.services.llm_client import use_groq, get_anthropic, get_groq, to_openai_tool, parse_groq_tool
from app.services.llm_client import GROQ_MODEL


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
    question_type: str = "",
    job_description: str = "",
    required_skills: list = None,
    parsed_resume: dict = None,
) -> dict:
    signals_str = "\n".join(f"- {s}" for s in expected_signals) if expected_signals else "None specified"

    background = "Background not available"
    if parsed_resume:
        yoe = parsed_resume.get("years_of_experience", "unknown")
        skills = ", ".join((parsed_resume.get("skills") or [])[:8])
        exps = parsed_resume.get("experience") or []
        last_role = ""
        if exps:
            e = exps[0]
            last_role = f"{e.get('title', '')} at {e.get('company', '')}"
        background = f"{yoe} years experience."
        if last_role:
            background += f" Last role: {last_role}."
        if skills:
            background += f" Skills: {skills}"

    skills_req = ", ".join(required_skills or []) or "not specified"
    jd_excerpt = (job_description or "")[:300]

    prompt = f"""Evaluate this candidate's answer to an interview question.

Role requires: {skills_req}
Job context: {jd_excerpt}
Candidate background: {background}

Question ({question_type}): {question_text}

Expected signals in a strong answer:
{signals_str}

Candidate's answer:
{answer}

Score 0-10 on relevance, clarity, depth. Consider whether the answer
reflects the depth expected for someone with their background applying to this role.
Specific real-world examples and evidence = higher depth score."""

    if use_groq():
        try:
            response = await get_groq().chat.completions.create(
                model=GROQ_MODEL,
                max_tokens=512,
                tools=[to_openai_tool(EVAL_TOOL)],
                tool_choice={"type": "function", "function": {"name": "evaluate_answer"}},
                messages=[{"role": "user", "content": prompt}],
            )
            result = parse_groq_tool(response, "evaluate_answer")
            if result:
                return result
        except Exception:
            pass
        return {"relevance": 5.0, "clarity": 5.0, "depth": 5.0, "evidence": "", "justification": "Evaluation unavailable"}

    # Anthropic path (production)
    try:
        response = await get_anthropic().messages.create(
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
