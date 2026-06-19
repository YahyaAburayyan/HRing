"""Tests for the personalized fallback in question_generator.

The LLM path needs network + keys, so we cover only the deterministic fallback
that activates when Anthropic/Groq fails. This is the most important slice to
test: it's the only path that runs at all when AI is unavailable.
"""
from app.services.question_generator import _build_personalized_fallback


def _types(qs):
    return [q["type"] for q in qs]


class TestPersonalizedFallback:
    def test_returns_exactly_five_questions(self):
        """Fallback shape is fixed at 5 questions so downstream UI is predictable."""
        qs = _build_personalized_fallback("job desc", ["Python"], None)
        assert len(qs) == 5

    def test_mix_includes_at_least_two_technical_and_two_behavioral(self):
        qs = _build_personalized_fallback("desc", ["Go"], None)
        types = _types(qs)
        assert types.count("technical") >= 2
        assert types.count("behavioral") >= 2

    def test_includes_primary_skill_in_text(self):
        qs = _build_personalized_fallback("desc", ["Kubernetes"], None)
        assert any("Kubernetes" in q["text"] for q in qs), (
            "Fallback must mention the JD's first required skill — otherwise it "
            "isn't personalized and we may as well use the old static set."
        )

    def test_references_candidate_company_when_resume_present(self):
        resume = {
            "experience": [
                {"company": "Acme Corp", "title": "Senior Engineer", "duration": "3y"},
            ],
            "skills": ["Python"],
        }
        qs = _build_personalized_fallback("desc", ["Python"], resume)
        assert any("Acme Corp" in q["text"] for q in qs)

    def test_no_resume_does_not_crash(self):
        # parsed_resume can be None when resume parsing failed entirely.
        qs = _build_personalized_fallback("desc", [], None)
        assert len(qs) == 5
        for q in qs:
            assert q["text"]
            assert q["type"] in ("technical", "behavioral", "situational")
            assert isinstance(q["expected_signals"], list)

    def test_handles_skill_filter_empty_strings(self):
        """Defensive: a required_skills entry of "" used to render '$primary_skill$'
        style placeholders. Guard rail."""
        qs = _build_personalized_fallback("desc", ["", "Rust"], None)
        # Empty strings should be filtered out, so "Rust" becomes the primary.
        assert any("Rust" in q["text"] for q in qs)
