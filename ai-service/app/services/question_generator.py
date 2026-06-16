QUESTION_TOOL = {
    "name": "generate_interview_questions",
    "description": "Generate tailored interview questions based on a job description and candidate resume",
    "input_schema": {
        "type": "object",
        "properties": {
            "questions": {
                "type": "array",
                "minItems": 5,
                "maxItems": 7,
                "items": {
                    "type": "object",
                    "properties": {
                        "text": {"type": "string", "description": "The interview question"},
                        "type": {
                            "type": "string",
                            "enum": ["technical", "behavioral", "situational"],
                        },
                        "expected_signals": {
                            "type": "array",
                            "items": {"type": "string"},
                            "description": "Key signals to look for in a strong answer",
                        },
                    },
                    "required": ["text", "type", "expected_signals"],
                },
            }
        },
        "required": ["questions"],
    },
}


def _build_personalized_fallback(
    job_description: str,
    required_skills: list[str],
    parsed_resume: dict | None,
) -> list[dict]:
    """Template-based fallback that still references the JD + resume.

    Used when the LLM call fails — keeps questions tailored (not the same 5 strings
    for every candidate) so the interview stays useful without AI.
    """
    parsed = parsed_resume or {}
    skills = [s for s in (required_skills or []) if s]
    primary_skill = skills[0] if skills else None
    secondary_skill = skills[1] if len(skills) > 1 else None

    experiences = parsed.get("experience") or []
    recent = experiences[0] if experiences else None
    prior = experiences[1] if len(experiences) > 1 else None

    candidate_skills = [s for s in (parsed.get("skills") or []) if s]
    top_candidate_skill = candidate_skills[0] if candidate_skills else None

    questions: list[dict] = []

    if primary_skill:
        questions.append({
            "text": f"Walk me through a project where you used {primary_skill}. What problem were you solving, and what trade-offs did you make?",
            "type": "technical",
            "expected_signals": [f"hands-on {primary_skill} experience", "trade-off reasoning", "outcome"],
        })
    else:
        questions.append({
            "text": "Walk me through a recent technical project. What problem were you solving, and what trade-offs did you make?",
            "type": "technical",
            "expected_signals": ["technical depth", "trade-off reasoning", "outcome"],
        })

    if recent and recent.get("company"):
        title = recent.get("title") or "your role"
        company = recent["company"]
        questions.append({
            "text": f"In your time as {title} at {company}, what was the most impactful thing you shipped, and what was your specific contribution?",
            "type": "behavioral",
            "expected_signals": ["specific contribution", "measurable impact", "ownership"],
        })
    else:
        questions.append({
            "text": "Tell me about the most impactful project you've shipped and what your specific contribution was.",
            "type": "behavioral",
            "expected_signals": ["specific contribution", "measurable impact", "ownership"],
        })

    if secondary_skill:
        questions.append({
            "text": f"How would you rate your depth with {secondary_skill}? Give a concrete example of how you've used it under pressure.",
            "type": "technical",
            "expected_signals": [f"{secondary_skill} fluency", "self-awareness", "concrete example"],
        })
    elif top_candidate_skill:
        questions.append({
            "text": f"You list {top_candidate_skill} as a strength — how would you teach it to someone joining your team next week?",
            "type": "technical",
            "expected_signals": ["teaching clarity", "mental model", "depth"],
        })
    else:
        questions.append({
            "text": "What technology or skill are you currently working on improving, and why?",
            "type": "technical",
            "expected_signals": ["self-awareness", "learning approach", "depth"],
        })

    if prior and prior.get("company"):
        questions.append({
            "text": f"Looking back at your time at {prior['company']}, what would you do differently in your first 30 days if you joined again?",
            "type": "situational",
            "expected_signals": ["self-reflection", "prioritization", "lessons learned"],
        })
    else:
        questions.append({
            "text": "Imagine you're joining this role on day one. What questions would you ask, and what would you focus on in your first 30 days?",
            "type": "situational",
            "expected_signals": ["onboarding plan", "stakeholder mapping", "prioritization"],
        })

    questions.append({
        "text": "Describe a time you disagreed with a teammate or manager about a technical approach. How did you handle it?",
        "type": "behavioral",
        "expected_signals": ["communication", "evidence-based reasoning", "outcome"],
    })

    return questions


async def generate_questions(
    job_description: str,
    required_skills: list[str],
    parsed_resume: dict,
) -> tuple[list[dict], bool]:
    """Generate interview questions.

    Returns (questions, used_fallback). `used_fallback` is True when the LLM
    call failed and we returned the template-based personalized fallback.
    """
    # Lazy import keeps the anthropic / openai SDKs out of import-time so the
    # pure `_build_personalized_fallback` can be unit-tested without them.
    from app.services.llm_client import (
        use_groq, get_anthropic, get_groq, to_openai_tool, parse_groq_tool, GROQ_MODEL,
    )

    skills_str = ", ".join(required_skills) if required_skills else "not specified"

    experience_lines = ""
    if parsed_resume and parsed_resume.get("experience"):
        for exp in parsed_resume["experience"][:3]:
            title = exp.get("title", "")
            company = exp.get("company", "")
            duration = exp.get("duration", "")
            experience_lines += f"  - {title} at {company} ({duration})\n"

    years_exp = parsed_resume.get("years_of_experience", "unknown") if parsed_resume else "unknown"
    candidate_skills = ", ".join((parsed_resume.get("skills") or [])[:10]) if parsed_resume else "not specified"

    prompt = f"""You are an expert interviewer. Generate 5-7 tailored interview questions.

Job Description:
{job_description}

Required Skills: {skills_str}

Candidate Profile:
- Years of experience: {years_exp}
- Key skills: {candidate_skills}
- Recent roles:
{experience_lines or "  Not provided"}

Instructions:
- Where relevant, reference the candidate's actual companies or roles (e.g., "In your time at X...")
- Match question depth to seniority: {years_exp} years of experience
- Mix: at least 2 technical, 2 behavioral, 1 situational
- For each question include expected_signals a strong candidate demonstrates"""

    if use_groq():
        try:
            response = await get_groq().chat.completions.create(
                model=GROQ_MODEL,
                max_tokens=2048,
                tools=[to_openai_tool(QUESTION_TOOL)],
                tool_choice={"type": "function", "function": {"name": "generate_interview_questions"}},
                messages=[{"role": "user", "content": prompt}],
            )
            result = parse_groq_tool(response, "generate_interview_questions")
            if result and result.get("questions"):
                return result["questions"], False
        except Exception:
            pass
        return _build_personalized_fallback(job_description, required_skills, parsed_resume), True

    # Anthropic path (production)
    try:
        response = await get_anthropic().messages.create(
            model="claude-sonnet-4-6",
            max_tokens=2048,
            tools=[QUESTION_TOOL],
            tool_choice={"type": "tool", "name": "generate_interview_questions"},
            messages=[{"role": "user", "content": prompt}],
        )
        for block in response.content:
            if block.type == "tool_use" and block.name == "generate_interview_questions":
                qs = block.input.get("questions")
                if qs:
                    return qs, False
    except Exception:
        pass
    return _build_personalized_fallback(job_description, required_skills, parsed_resume), True
