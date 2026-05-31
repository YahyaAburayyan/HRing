import json
from anthropic import AsyncAnthropic
from openai import AsyncOpenAI
from app.config import settings

_anthropic = None
_groq = None

GROQ_MODEL = "llama-3.3-70b-versatile"


def use_groq() -> bool:
    return bool(settings.GROQ_API_KEY)


def get_anthropic() -> AsyncAnthropic:
    global _anthropic
    if _anthropic is None:
        _anthropic = AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)
    return _anthropic


def get_groq() -> AsyncOpenAI:
    global _groq
    if _groq is None:
        _groq = AsyncOpenAI(
            api_key=settings.GROQ_API_KEY,
            base_url="https://api.groq.com/openai/v1",
        )
    return _groq


def to_openai_tool(tool: dict) -> dict:
    """Convert Anthropic tool schema to OpenAI/Groq format."""
    return {
        "type": "function",
        "function": {
            "name": tool["name"],
            "description": tool["description"],
            "parameters": tool["input_schema"],
        },
    }


def parse_groq_tool(response, tool_name: str) -> dict | None:
    """Extract tool call result from an OpenAI/Groq response."""
    if not response.choices:
        return None
    tool_calls = response.choices[0].message.tool_calls or []
    for tc in tool_calls:
        if tc.function.name == tool_name:
            return json.loads(tc.function.arguments)
    return None
