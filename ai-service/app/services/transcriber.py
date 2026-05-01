import io
from openai import AsyncOpenAI
from app.config import settings
from app.services.storage import download_file

_client = None


def _get_client() -> AsyncOpenAI:
    global _client
    if _client is None:
        _client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
    return _client


async def transcribe_video(video_key: str) -> str:
    file_bytes = download_file(video_key)
    ext = video_key.rsplit(".", 1)[-1] if "." in video_key else "webm"
    filename = f"audio.{ext}"

    client = _get_client()
    transcript = await client.audio.transcriptions.create(
        model="whisper-1",
        file=(filename, io.BytesIO(file_bytes), f"video/{ext}"),
    )
    return transcript.text
