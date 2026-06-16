"""Shared pytest fixtures.

Most tests in this suite are pure — they exercise scoring/aggregation logic
that doesn't touch the database, LLM, or HTTP. Heavyweight integration
fixtures (DB, app client) live here too so future tests can opt in.
"""
from types import SimpleNamespace

import pytest


@pytest.fixture
def make_question():
    """Cheap stand-in for SQLAlchemy Question rows used by the aggregator.

    The aggregator only reads `.type` and `.text`, so we don't need a real
    model — a namespace object satisfies it and keeps the test pure.
    """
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
