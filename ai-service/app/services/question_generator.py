import json
from app.services.llm_client import use_groq, get_anthropic, get_groq, to_openai_tool, parse_groq_tool
from app.services.llm_client import GROQ_MODEL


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

FALLBACK_QUESTIONS = [
    {"text": "Tell me about your most challenging project and how you handled it.", "type": "behavioral", "expected_signals": ["structured explanation", "problem-solving approach", "outcome"]},
    {"text": "Describe a time you had to learn a new skill quickly. How did you approach it?", "type": "behavioral", "expected_signals": ["learning strategy", "adaptability", "concrete example"]},
    {"text": "How do you prioritize tasks when working on multiple deadlines?", "type": "situational", "expected_signals": ["prioritization framework", "communication", "examples"]},
    {"text": "What is your experience with the main technical requirements for this role?", "type": "technical", "expected_signals": ["specific technologies", "depth of knowledge", "practical application"]},
    {"text": "Describe a conflict with a teammate and how you resolved it.", "type": "behavioral", "expected_signals": ["communication", "empathy", "resolution outcome"]},
]


async def generate_questions(
    job_description: str,
    required_skills: list[str],
    parsed_resume: dict,
) -> list[dict]:
    skills_str = ", ".join(required_skills) if required_skills else "not specified"
    resume_summary = json.dumps(parsed_resume, indent=2) if parsed_resume else "Not available"

    prompt = f"""You are an expert interviewer. Generate 5-7 tailored interview questions for a candidate.

Job Description:
{job_description}

Required Skills: {skills_str}

Candidate Resume Summary:
{resume_summary}

Generate a mix of technical, behavioral, and situational questions. For each question, include the expected signals a strong candidate would demonstrate."""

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
            if result:
                return result.get("questions", FALLBACK_QUESTIONS)
        except Exception:
            pass
        return FALLBACK_QUESTIONS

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
                return block.input.get("questions", FALLBACK_QUESTIONS)
    except Exception:
        pass
    return FALLBACK_QUESTIONS
