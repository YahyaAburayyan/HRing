import io
import json
import pdfplumber
import docx
from anthropic import AsyncAnthropic
from app.config import settings

_client = None


def _get_client() -> AsyncAnthropic:
    global _client
    if _client is None:
        _client = AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)
    return _client


def extract_text(file_bytes: bytes, mime_type: str) -> str:
    if mime_type == "application/pdf":
        with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
            return "\n".join(page.extract_text() or "" for page in pdf.pages)
    else:
        doc = docx.Document(io.BytesIO(file_bytes))
        return "\n".join(p.text for p in doc.paragraphs)


PARSE_TOOL = {
    "name": "extract_resume",
    "description": "Extract structured information from a resume",
    "input_schema": {
        "type": "object",
        "properties": {
            "full_name": {"type": "string"},
            "email": {"type": "string"},
            "phone": {"type": "string"},
            "location": {"type": "string"},
            "summary": {"type": "string"},
            "skills": {"type": "array", "items": {"type": "string"}},
            "experience": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "company": {"type": "string"},
                        "title": {"type": "string"},
                        "duration": {"type": "string"},
                        "highlights": {"type": "array", "items": {"type": "string"}},
                    },
                    "required": ["company", "title", "duration", "highlights"],
                },
            },
            "education": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "institution": {"type": "string"},
                        "degree": {"type": "string"},
                        "field": {"type": "string"},
                        "year": {"type": "integer"},
                    },
                    "required": ["institution", "degree", "field"],
                },
            },
            "years_of_experience": {"type": "number"},
        },
        "required": ["full_name", "summary", "skills", "experience", "education", "years_of_experience"],
    },
}


async def parse_resume(file_bytes: bytes, mime_type: str) -> dict:
    text = extract_text(file_bytes, mime_type)
    if len(text.strip()) < 200:
        return {"error": "insufficient_text", "raw_text": text}

    client = _get_client()
    for attempt in range(2):
        try:
            response = await client.messages.create(
                model="claude-haiku-4-5-20251001",
                max_tokens=1024,
                tools=[PARSE_TOOL],
                tool_choice={"type": "tool", "name": "extract_resume"},
                messages=[
                    {
                        "role": "user",
                        "content": f"Extract structured data from this resume:\n\n{text}",
                    }
                ],
            )
            for block in response.content:
                if block.type == "tool_use" and block.name == "extract_resume":
                    return block.input
        except Exception:
            if attempt == 1:
                raise
    return {}
