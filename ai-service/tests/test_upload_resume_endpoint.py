"""
Integration tests for POST /api/v1/interview/{token}/resume.

Tests cover:
  - Valid PDF and DOCX uploads
  - The security fix: magic bytes override the declared Content-Type header
  - Rejection of every common non-document file type
  - File size gate (exactly at limit vs. one byte over)
  - Interview state gates (not found, wrong status, missing candidate)
  - Correct downstream behaviour (file extension, MIME forwarded to background task)
"""
from unittest.mock import AsyncMock, patch
from fastapi import HTTPException
from fastapi.testclient import TestClient

import pytest

from app.main import app
from app.dependencies import get_db
from tests.conftest import (
    PDF_MIME, DOCX_MIME, MAX_RESUME_BYTES,
    pdf_bytes, docx_bytes, doc_bytes, exe_bytes, png_bytes, jpeg_bytes, gif_bytes,
    elf_bytes, html_bytes, script_bytes, csv_bytes, xml_bytes, json_bytes,
    rtf_bytes,
    make_interview, make_db, upload,
)


# ── Helpers for per-test client creation ──────────────────────────────────────

def _make_client(interview=None, db=None):
    """
    Context manager that wires up a TestClient with mocked DB, storage,
    and background task.  Returns the client — caller must use as 'with'.
    """
    if interview is None:
        interview = make_interview()
    if db is None:
        db, _ = make_db()

    def override_get_db():
        yield db

    class _Ctx:
        def __enter__(self_):
            app.dependency_overrides[get_db] = override_get_db
            self_._p1 = patch("app.routers.interviews._interview_or_404",
                               return_value=interview)
            self_._p2 = patch("app.services.storage.upload_file")
            self_._p3 = patch("app.routers.interviews._parse_and_generate_questions",
                               new=AsyncMock())
            self_._p1.start()
            self_._p2.start()
            self_._p3.start()
            self_._tc = TestClient(app).__enter__()
            return self_._tc

        def __exit__(self_, *args):
            self_._tc.__exit__(*args)
            self_._p1.stop()
            self_._p2.stop()
            self_._p3.stop()
            app.dependency_overrides.clear()

    return _Ctx()


# ══════════════════════════════════════════════════════════════════════════════
# 1. Happy path — valid uploads
# ══════════════════════════════════════════════════════════════════════════════

class TestValidUploads:
    def test_valid_pdf_returns_200(self, client):
        assert upload(client, pdf_bytes()).status_code == 200

    def test_valid_pdf_body_has_status_uploaded(self, client):
        resp = upload(client, pdf_bytes())
        assert resp.json()["status"] == "uploaded"

    def test_valid_pdf_body_has_key(self, client):
        resp = upload(client, pdf_bytes())
        assert "key" in resp.json()

    def test_valid_pdf_key_ends_with_pdf_extension(self, client):
        assert upload(client, pdf_bytes()).json()["key"].endswith(".pdf")

    def test_valid_docx_returns_200(self, client):
        assert upload(client, docx_bytes(), DOCX_MIME).status_code == 200

    def test_valid_docx_key_ends_with_docx_extension(self, client):
        assert upload(client, docx_bytes(), DOCX_MIME).json()["key"].endswith(".docx")

    def test_valid_pdf_at_size_limit_accepted(self, client):
        assert upload(client, pdf_bytes(MAX_RESUME_BYTES)).status_code == 200


# ══════════════════════════════════════════════════════════════════════════════
# 2. Security fix — magic bytes override the declared Content-Type
#    These are the core tests proving the vulnerability is fixed.
# ══════════════════════════════════════════════════════════════════════════════

class TestMagicBytesOverrideContentType:
    """
    Before the fix, the server trusted file.content_type (client-supplied).
    After the fix, only the actual file bytes decide acceptance.
    """

    # ── Legitimate file with a "wrong" declared type → still accepted ─────────

    def test_pdf_bytes_with_octet_stream_claim_accepted(self, client):
        resp = upload(client, pdf_bytes(), "application/octet-stream")
        assert resp.status_code == 200

    def test_pdf_bytes_with_text_plain_claim_accepted(self, client):
        resp = upload(client, pdf_bytes(), "text/plain")
        assert resp.status_code == 200

    def test_pdf_bytes_with_empty_content_type_accepted(self, client):
        resp = upload(client, pdf_bytes(), "")
        assert resp.status_code == 200

    def test_docx_bytes_with_octet_stream_claim_accepted(self, client):
        resp = upload(client, docx_bytes(), "application/octet-stream")
        assert resp.status_code == 200

    # ── Malicious file claiming to be PDF → rejected ───────────────────────────

    def test_exe_claiming_pdf_rejected(self, client):
        assert upload(client, exe_bytes(), PDF_MIME).status_code == 400

    def test_png_claiming_pdf_rejected(self, client):
        assert upload(client, png_bytes(), PDF_MIME).status_code == 400

    def test_jpeg_claiming_pdf_rejected(self, client):
        assert upload(client, jpeg_bytes(), PDF_MIME).status_code == 400

    def test_html_claiming_pdf_rejected(self, client):
        assert upload(client, html_bytes(), PDF_MIME).status_code == 400

    def test_shell_script_claiming_pdf_rejected(self, client):
        assert upload(client, script_bytes(), PDF_MIME).status_code == 400

    def test_elf_binary_claiming_pdf_rejected(self, client):
        assert upload(client, elf_bytes(), PDF_MIME).status_code == 400

    # ── Malicious file claiming to be DOCX → rejected ─────────────────────────

    def test_exe_claiming_docx_rejected(self, client):
        assert upload(client, exe_bytes(), DOCX_MIME).status_code == 400

    def test_png_claiming_docx_rejected(self, client):
        assert upload(client, png_bytes(), DOCX_MIME).status_code == 400

    def test_jpeg_claiming_docx_rejected(self, client):
        assert upload(client, jpeg_bytes(), DOCX_MIME).status_code == 400

    def test_html_claiming_docx_rejected(self, client):
        assert upload(client, html_bytes(), DOCX_MIME).status_code == 400

    def test_script_claiming_docx_rejected(self, client):
        assert upload(client, script_bytes(), DOCX_MIME).status_code == 400

    def test_csv_claiming_docx_rejected(self, client):
        assert upload(client, csv_bytes(), DOCX_MIME).status_code == 400


# ══════════════════════════════════════════════════════════════════════════════
# 3. Rejected file types (correct MIME or generic type — bytes decide)
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.parametrize("data,content_type", [
    (exe_bytes(),    "application/octet-stream"),
    (elf_bytes(),    "application/octet-stream"),
    (png_bytes(),    "image/png"),
    (jpeg_bytes(),   "image/jpeg"),
    (gif_bytes(),    "image/gif"),
    (html_bytes(),   "text/html"),
    (script_bytes(), "text/x-shellscript"),
    (csv_bytes(),    "text/csv"),
    (xml_bytes(),    "text/xml"),
    (json_bytes(),   "application/json"),
    (rtf_bytes(),    "application/rtf"),
    (b"\x00" * 100, "application/octet-stream"),   # null bytes
    (bytes(range(256)) * 2, "application/octet-stream"),  # random binary
    (b"",            PDF_MIME),                     # empty file
])
def test_rejected_file_types(client, data, content_type):
    assert upload(client, data, content_type).status_code == 400


# ══════════════════════════════════════════════════════════════════════════════
# 4. Rejection error message quality
# ══════════════════════════════════════════════════════════════════════════════

class TestErrorMessages:
    def test_wrong_file_type_message_mentions_pdf_or_docx(self, client):
        detail = upload(client, exe_bytes(), PDF_MIME).json()["detail"]
        assert "PDF" in detail or "DOCX" in detail

    def test_size_exceeded_message_mentions_5_mb(self, client):
        detail = upload(client, pdf_bytes(MAX_RESUME_BYTES + 1)).json()["detail"]
        assert "5 MB" in detail

    def test_doc_upload_returns_400(self, client):
        assert upload(client, doc_bytes(), "application/msword").status_code == 400

    def test_doc_upload_message_mentions_docx_or_pdf(self, client):
        detail = upload(client, doc_bytes(), "application/msword").json()["detail"]
        assert ".docx" in detail or "PDF" in detail

    def test_doc_upload_message_mentions_doc(self, client):
        detail = upload(client, doc_bytes(), "application/msword").json()["detail"]
        assert ".doc" in detail

    def test_doc_claiming_pdf_mime_still_rejected_with_specific_message(self, client):
        # Attacker sends .doc bytes but claims application/pdf — still caught by magic bytes
        detail = upload(client, doc_bytes(), PDF_MIME).json()["detail"]
        assert ".doc" in detail


# ══════════════════════════════════════════════════════════════════════════════
# 5. Size gate
# ══════════════════════════════════════════════════════════════════════════════

class TestSizeGate:
    def test_file_exactly_at_5mb_limit_accepted(self, client):
        assert upload(client, pdf_bytes(MAX_RESUME_BYTES)).status_code == 200

    def test_file_one_byte_over_5mb_rejected(self, client):
        assert upload(client, pdf_bytes(MAX_RESUME_BYTES + 1)).status_code == 400

    def test_file_10_bytes_over_rejected(self, client):
        assert upload(client, pdf_bytes(MAX_RESUME_BYTES + 10)).status_code == 400


# ══════════════════════════════════════════════════════════════════════════════
# 6. Interview state gates (before file is inspected)
# ══════════════════════════════════════════════════════════════════════════════

class TestInterviewStateGates:
    def test_unknown_token_returns_404(self):
        db, _ = make_db()
        with _make_client(
            interview=None,  # _interview_or_404 will raise
            db=db,
        ):
            pass  # we'll override _interview_or_404 below

        # Re-do with side_effect raising 404
        def override_get_db():
            yield make_db()[0]

        app.dependency_overrides[get_db] = override_get_db
        with (
            patch("app.routers.interviews._interview_or_404",
                  side_effect=HTTPException(status_code=404, detail="Interview not found")),
            patch("app.services.storage.upload_file"),
        ):
            with TestClient(app) as c:
                resp = upload(c, pdf_bytes())
        app.dependency_overrides.clear()
        assert resp.status_code == 404

    def test_submitted_interview_returns_409(self):
        interview = make_interview(status="submitted")
        with _make_client(interview=interview) as c:
            resp = upload(c, pdf_bytes())
        assert resp.status_code == 409

    def test_expired_interview_returns_409(self):
        interview = make_interview(status="expired")
        with _make_client(interview=interview) as c:
            resp = upload(c, pdf_bytes())
        assert resp.status_code == 409

    def test_failed_interview_returns_409(self):
        interview = make_interview(status="failed")
        with _make_client(interview=interview) as c:
            resp = upload(c, pdf_bytes())
        assert resp.status_code == 409

    def test_interview_without_candidate_returns_400(self):
        interview = make_interview(candidate_id=None)
        with _make_client(interview=interview) as c:
            resp = upload(c, pdf_bytes())
        assert resp.status_code == 400


# ══════════════════════════════════════════════════════════════════════════════
# 7. Downstream correctness — actual_mime is used, not content_type
# ══════════════════════════════════════════════════════════════════════════════

class TestDownstreamMimePropagation:
    def test_pdf_uploaded_with_wrong_header_gets_pdf_key(self, client):
        # Even if content_type claims octet-stream, bytes say PDF → .pdf key
        resp = upload(client, pdf_bytes(), "application/octet-stream")
        assert resp.json()["key"].endswith(".pdf")

    def test_docx_uploaded_with_wrong_header_gets_docx_key(self, client):
        resp = upload(client, docx_bytes(), "application/octet-stream")
        assert resp.json()["key"].endswith(".docx")

    def test_storage_called_once_for_valid_pdf(self, interview, mock_db):
        db, _ = mock_db

        def override_get_db():
            yield db

        app.dependency_overrides[get_db] = override_get_db
        with (
            patch("app.routers.interviews._interview_or_404", return_value=interview),
            patch("app.services.storage.upload_file") as mock_upload,
            patch("app.routers.interviews._parse_and_generate_questions", new=AsyncMock()),
        ):
            with TestClient(app) as c:
                upload(c, pdf_bytes())
            assert mock_upload.call_count == 1

        app.dependency_overrides.clear()

    def test_storage_called_with_sniffed_pdf_mime(self, interview, mock_db):
        db, _ = mock_db

        def override_get_db():
            yield db

        app.dependency_overrides[get_db] = override_get_db
        with (
            patch("app.routers.interviews._interview_or_404", return_value=interview),
            patch("app.services.storage.upload_file") as mock_upload,
            patch("app.routers.interviews._parse_and_generate_questions", new=AsyncMock()),
        ):
            with TestClient(app) as c:
                # Send with wrong declared type — should still store as PDF MIME
                upload(c, pdf_bytes(), "application/octet-stream")

            _key, _bytes, stored_mime = mock_upload.call_args.args
            assert stored_mime == PDF_MIME

        app.dependency_overrides.clear()

    def test_storage_not_called_for_rejected_file(self, interview, mock_db):
        db, _ = mock_db

        def override_get_db():
            yield db

        app.dependency_overrides[get_db] = override_get_db
        with (
            patch("app.routers.interviews._interview_or_404", return_value=interview),
            patch("app.services.storage.upload_file") as mock_upload,
            patch("app.routers.interviews._parse_and_generate_questions", new=AsyncMock()),
        ):
            with TestClient(app) as c:
                upload(c, exe_bytes(), PDF_MIME)
            assert mock_upload.call_count == 0

        app.dependency_overrides.clear()
