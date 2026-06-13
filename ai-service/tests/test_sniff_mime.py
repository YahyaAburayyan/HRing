"""
Unit tests for _sniff_mime() in app/routers/interviews.py.

_sniff_mime reads the first few bytes of a file and returns its canonical
MIME type, or None when the bytes don't match any allowed format.  These
tests cover valid formats, every relevant rejection case, boundary lengths,
and positional correctness (magic not at start → rejected).
"""
import io
import zipfile

import pytest

from app.routers.interviews import _sniff_mime

PDF_MIME  = "application/pdf"
DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"


# ── Helpers ───────────────────────────────────────────────────────────────────

def minimal_pdf(extra: bytes = b"") -> bytes:
    return b"%PDF-1.4\n" + extra

def minimal_docx_magic(extra: bytes = b"") -> bytes:
    return b"PK\x03\x04" + extra

def realistic_docx() -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", "<?xml version='1.0'?><Types/>")
        z.writestr("word/document.xml", "<w:document/>")
    return buf.getvalue()


# ── Positive: valid inputs return the correct MIME ────────────────────────────

class TestSniffMimePositive:
    def test_pdf_exact_magic_4_bytes(self):
        assert _sniff_mime(b"%PDF") == PDF_MIME

    def test_pdf_minimal_header(self):
        assert _sniff_mime(minimal_pdf()) == PDF_MIME

    def test_pdf_with_large_payload(self):
        # Magic bytes matter, not size
        assert _sniff_mime(minimal_pdf(b"x" * 100_000)) == PDF_MIME

    def test_pdf_version_15(self):
        assert _sniff_mime(b"%PDF-1.5\n%%EOF") == PDF_MIME

    def test_pdf_version_20(self):
        assert _sniff_mime(b"%PDF-2.0\n%%EOF") == PDF_MIME

    def test_docx_exact_magic_4_bytes(self):
        assert _sniff_mime(b"PK\x03\x04") == DOCX_MIME

    def test_docx_minimal_magic_with_zip_fields(self):
        # Local file header with version + flags
        assert _sniff_mime(minimal_docx_magic(b"\x14\x00\x00\x00\x08\x00")) == DOCX_MIME

    def test_docx_realistic_zip_structure(self):
        assert _sniff_mime(realistic_docx()) == DOCX_MIME

    def test_docx_large_file(self):
        assert _sniff_mime(minimal_docx_magic(b"\x00" * 100_000)) == DOCX_MIME


# ── Negative: empty / too-short inputs ────────────────────────────────────────

class TestSniffMimeBoundaryLengths:
    def test_empty_bytes(self):
        assert _sniff_mime(b"") is None

    def test_one_byte(self):
        assert _sniff_mime(b"%") is None

    def test_two_bytes(self):
        assert _sniff_mime(b"%P") is None

    def test_three_bytes_incomplete_pdf(self):
        # "%PD" — one byte short of the full "%PDF" signature
        assert _sniff_mime(b"%PD") is None

    def test_three_bytes_incomplete_docx(self):
        # "PK\x03" — one byte short of "PK\x03\x04"
        assert _sniff_mime(b"PK\x03") is None

    def test_exactly_4_bytes_pdf_match(self):
        assert _sniff_mime(b"%PDF") == PDF_MIME

    def test_exactly_4_bytes_docx_match(self):
        assert _sniff_mime(b"PK\x03\x04") == DOCX_MIME

    def test_exactly_4_bytes_no_match(self):
        assert _sniff_mime(b"PK\x05\x06") is None   # end-of-central-dir, not local file


# ── Negative: common attack / mismatch vectors ────────────────────────────────

class TestSniffMimeRejections:
    def test_pe_executable(self):
        assert _sniff_mime(b"MZ\x90\x00" + b"\x00" * 200) is None

    def test_elf_executable(self):
        assert _sniff_mime(b"\x7fELF" + b"\x00" * 100) is None

    def test_png_image(self):
        assert _sniff_mime(b"\x89PNG\r\n\x1a\n" + b"\x00" * 100) is None

    def test_jpeg_image(self):
        assert _sniff_mime(b"\xff\xd8\xff\xe0" + b"\x00" * 100) is None

    def test_gif_image(self):
        assert _sniff_mime(b"GIF89a" + b"\x00" * 50) is None

    def test_bmp_image(self):
        assert _sniff_mime(b"BM" + b"\x00" * 50) is None

    def test_html_doctype(self):
        assert _sniff_mime(b"<!DOCTYPE html><html></html>") is None

    def test_html_lowercase_tag(self):
        assert _sniff_mime(b"<html><head/></html>") is None

    def test_bash_script(self):
        assert _sniff_mime(b"#!/bin/bash\nexec rm -rf /\n") is None

    def test_python_script(self):
        assert _sniff_mime(b"#!/usr/bin/env python3\nprint('x')\n") is None

    def test_csv_text(self):
        assert _sniff_mime(b"Name,Email,Phone\nJohn,j@j.com,555\n") is None

    def test_xml_file(self):
        assert _sniff_mime(b"<?xml version='1.0'?><root/>") is None

    def test_json_file(self):
        assert _sniff_mime(b'{"key": "malicious": true}') is None

    def test_rtf_file(self):
        assert _sniff_mime(b"{\\rtf1\\ansi Hello}") is None

    def test_legacy_doc_ole2_header(self):
        # .doc is detected (returns application/msword) but is NOT in ALLOWED_RESUME_TYPES
        assert _sniff_mime(b"\xd0\xcf\x11\xe0" + b"\x00" * 200) == "application/msword"

    def test_legacy_doc_exact_magic(self):
        assert _sniff_mime(b"\xd0\xcf\x11\xe0") == "application/msword"

    def test_null_bytes(self):
        assert _sniff_mime(b"\x00\x00\x00\x00\x00") is None

    def test_all_byte_values(self):
        # bytes(range(256)) starts with 0x00, not a known magic
        assert _sniff_mime(bytes(range(256))) is None

    def test_zip_end_of_central_directory(self):
        # PK\x05\x06 is a valid ZIP record, but not a local file header
        assert _sniff_mime(b"PK\x05\x06" + b"\x00" * 18) is None

    def test_zip_data_descriptor(self):
        # PK\x07\x08 is another ZIP record type, not a local file header
        assert _sniff_mime(b"PK\x07\x08" + b"\x00" * 16) is None


# ── Positional: magic must be at byte 0 ───────────────────────────────────────

class TestSniffMimePosition:
    def test_pdf_magic_offset_by_one(self):
        # A single leading byte before the PDF magic → rejected
        assert _sniff_mime(b"\x00%PDF-1.4") is None

    def test_pdf_magic_offset_by_space(self):
        assert _sniff_mime(b" %PDF-1.4") is None

    def test_docx_magic_offset_by_one(self):
        assert _sniff_mime(b"\x00PK\x03\x04") is None

    def test_docx_magic_mid_file(self):
        # Valid DOCX magic buried after garbage bytes
        assert _sniff_mime(b"garbage" + b"PK\x03\x04" + b"\x00" * 50) is None

    def test_pdf_magic_mid_file(self):
        assert _sniff_mime(b"garbage" + b"%PDF-1.4" + b"\x00" * 50) is None
