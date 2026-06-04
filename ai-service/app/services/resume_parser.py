import io
import pdfplumber
import docx
from app.services.llm_client import use_groq, get_anthropic, get_groq, to_openai_tool, parse_groq_tool
from app.services.llm_client import GROQ_MODEL


def _ocr_pdf(file_bytes: bytes) -> str:
    """OCR fallback for scanned / image-only PDFs that carry no embedded text.

    Lazy-imports so a missing system dependency (tesseract / poppler) degrades to
    an empty string rather than crashing the whole parse.
    """
    try:
        import pytesseract
        from pdf2image import convert_from_bytes

        pages = convert_from_bytes(file_bytes, dpi=200)
        return "\n".join(pytesseract.image_to_string(p) for p in pages)
    except Exception:
        return ""


def extract_text(file_bytes: bytes, mime_type: str) -> str:
    if mime_type == "application/pdf":
        with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
            text = "\n".join(page.extract_text() or "" for page in pdf.pages)
        # Scanned/image-only PDFs yield little or no embedded text — fall back to OCR.
        if len(text.strip()) < 100:
            ocr_text = _ocr_pdf(file_bytes)
            if len(ocr_text.strip()) > len(text.strip()):
                text = ocr_text
        return text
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

_PROMPT = "Extract structured data from this resume:\n\n{text}"


async def parse_resume(file_bytes: bytes, mime_type: str) -> dict:
    text = extract_text(file_bytes, mime_type)
    if len(text.strip()) < 200:
        return {"error": "insufficient_text", "raw_text": text}

    prompt = _PROMPT.format(text=text)

    if use_groq():
        try:
            response = await get_groq().chat.completions.create(
                model=GROQ_MODEL,
                max_tokens=1024,
                tools=[to_openai_tool(PARSE_TOOL)],
                tool_choice={"type": "function", "function": {"name": "extract_resume"}},
                messages=[{"role": "user", "content": prompt}],
            )
            result = parse_groq_tool(response, "extract_resume")
            if result:
                return result
        except Exception:
            pass
        return {}

    # Anthropic path (production)
    client = get_anthropic()
    for attempt in range(2):
        try:
            response = await client.messages.create(
                model="claude-haiku-4-5-20251001",
                max_tokens=1024,
                tools=[PARSE_TOOL],
                tool_choice={"type": "tool", "name": "extract_resume"},
                messages=[{"role": "user", "content": prompt}],
            )
            for block in response.content:
                if block.type == "tool_use" and block.name == "extract_resume":
                    return block.input
        except Exception:
            pass
    return {}
