"""Shared fixtures for the HRing test suite."""
import io
import zipfile
from types import SimpleNamespace
from uuid import uuid4
from unittest.mock import MagicMock, AsyncMock, patch

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.dependencies import get_db
from app.rate_limit import limiter as _rate_limiter

# ── Rate-limiter: disabled for all tests ─────────────────────────────────────

@pytest.fixture(autouse=True)
def _disable_rate_limiter():
    """Disable slowapi rate limiting for every test in the suite."""
    original = _rate_limiter.enabled
    _rate_limiter.enabled = False
    yield
    _rate_limiter.enabled = original

# ── Constants ─────────────────────────────────────────────────────────────────

PDF_MIME  = "application/pdf"
DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
MAX_RESUME_BYTES = 5 * 1024 * 1024
FAKE_TOKEN = "test-interview-token"

# ── File byte factories ────────────────────────────────────────────────────────

def pdf_bytes(size: int = 512) -> bytes:
    header = b"%PDF-1.4\n"
    return header + b"x" * max(0, size - len(header))

def docx_bytes() -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", "<?xml version='1.0'?><Types/>")
        z.writestr("word/document.xml", "<w:document/>")
    return buf.getvalue()

def exe_bytes() -> bytes:
    return b"MZ\x90\x00" + b"\x00" * 200

def png_bytes() -> bytes:
    return b"\x89PNG\r\n\x1a\n" + b"\x00" * 100

def jpeg_bytes() -> bytes:
    return b"\xff\xd8\xff\xe0" + b"\x00" * 100

def doc_bytes() -> bytes:
    return b"\xd0\xcf\x11\xe0" + b"\x00" * 200  # OLE2 compound document (Word 97-2003)

def gif_bytes() -> bytes:
    return b"GIF89a" + b"\x00" * 50

def elf_bytes() -> bytes:
    return b"\x7fELF" + b"\x00" * 100

def html_bytes() -> bytes:
    return b"<!DOCTYPE html><html><body>evil</body></html>"

def script_bytes() -> bytes:
    return b"#!/bin/bash\nexec rm -rf /\n"

def csv_bytes() -> bytes:
    return b"name,email\njohn,john@evil.com\n"

def xml_bytes() -> bytes:
    return b"<?xml version='1.0'?><root/>"

def json_bytes() -> bytes:
    return b'{"key": "value"}'

def rtf_bytes() -> bytes:
    return b"{\\rtf1\\ansi\\deff0 Hello}"

# ── Interview / DB mock factories ─────────────────────────────────────────────

_UNSET = object()

def make_interview(status: str = "in_progress", candidate_id=_UNSET) -> MagicMock:
    m = MagicMock()
    m.id = uuid4()
    m.candidate_id = uuid4() if candidate_id is _UNSET else candidate_id
    m.job_id = uuid4()
    m.status = status
    return m

def make_db() -> tuple[MagicMock, MagicMock]:
    """Returns (db_session_mock, candidate_mock)."""
    db = MagicMock()
    candidate = MagicMock()
    db.query.return_value.filter.return_value.first.return_value = candidate
    return db, candidate

# ── Client fixture (standard happy-path setup) ────────────────────────────────

@pytest.fixture
def interview():
    return make_interview()

@pytest.fixture
def mock_db():
    return make_db()

@pytest.fixture
def client(interview, mock_db):
    db, _ = mock_db

    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db

    with (
        patch("app.routers.interviews._interview_or_404", return_value=interview),
        patch("app.services.storage.upload_file"),
        patch("app.routers.interviews._parse_and_generate_questions", new=AsyncMock()),
    ):
        with TestClient(app) as c:
            yield c

    app.dependency_overrides.clear()

# ── Upload helper ─────────────────────────────────────────────────────────────

def upload(client: TestClient, data: bytes, content_type: str = PDF_MIME) -> object:
    return client.post(
        f"/api/v1/interview/{FAKE_TOKEN}/resume",
        files={"file": ("resume", io.BytesIO(data), content_type)},
    )


# ── Aggregator / question-generator fixtures ──────────────────────────────────

@pytest.fixture
def make_question():
    """Cheap stand-in for SQLAlchemy Question rows used by the aggregator."""
    def _make(qtype: str = "technical", text: str = "Tell me about X"):
        return SimpleNamespace(type=qtype, text=text)
    return _make


@pytest.fixture
def make_eval_entry(make_question):
    """Build one {"question", "eval"} entry as the pipeline persists it."""
    def _make(
        qtype: str = "technical",
        relevance: float = 7.0,
        clarity: float = 7.0,
        depth: float = 7.0,
        evidence: str = "",
        justification: str = "",
        text: str = "Tell me about X",
    ):
        return {
            "question": make_question(qtype=qtype, text=text),
            "eval": {
                "relevance": relevance,
                "clarity": clarity,
                "depth": depth,
                "evidence": evidence,
                "justification": justification,
            },
        }
    return _make
