import io

from openai import AsyncOpenAI

from app.config import settings
from app.services.llm_client import use_groq, get_groq
from app.services.storage import download_file

# Groq hosts Whisper behind an OpenAI-compatible API — free and cloud-based,
# so there's no local model / torch / RAM burden on the deploy host.
# Falls back to OpenAI's Whisper API when no GROQ_API_KEY is configured.
GROQ_WHISPER_MODEL = "whisper-large-v3-turbo"
OPENAI_WHISPER_MODEL = "whisper-1"

# Bias Whisper for the Arabic-English code-switching common in Palestinian
# interviews: keeps English technical terms in Latin script instead of
# transliterating them into Arabic (e.g. "React" not "رياكت"). We deliberately
# do NOT pass a `language` arg — forcing one makes code-switching worse; Whisper's
# auto-detection handles mixed speech better.
TRANSCRIBE_PROMPT = (
    "This is a job interview. The speaker mixes Palestinian Arabic and English "
    "and uses English technical terms such as React, Python, API, database, "
    "deployment, and frontend. Transcribe each language in its own script."
)

_openai = None


def _get_openai() -> AsyncOpenAI:
    global _openai
    if _openai is None:
        _openai = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
    return _openai


async def transcribe_video(video_key: str) -> str:
    file_bytes = download_file(video_key)
    ext = video_key.rsplit(".", 1)[-1] if "." in video_key else "webm"
    file_arg = (f"audio.{ext}", io.BytesIO(file_bytes), f"video/{ext}")

    if use_groq():
        client, model = get_groq(), GROQ_WHISPER_MODEL
    else:
        client, model = _get_openai(), OPENAI_WHISPER_MODEL

    transcript = await client.audio.transcriptions.create(
        model=model, file=file_arg, prompt=TRANSCRIBE_PROMPT
    )
    return (transcript.text or "").strip()
