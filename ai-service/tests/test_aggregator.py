"""Tests for the scoring aggregator.

These run without a database, LLM, or network — they exercise the pure
business logic that converts per-answer eval dicts into the recruiter-facing
score breakdown.
"""
import pytest

from app.services.aggregator import aggregate_scores, generate_summary
from app.scoring.config import (
    WEIGHT_TECHNICAL,
    WEIGHT_COMMUNICATION,
    WEIGHT_EXPERIENCE,
)


class TestAggregateScores:
    def test_empty_evaluations_returns_zero_block(self):
        """No answers should never crash — return a zeroed scorecard."""
        result = aggregate_scores([])
        assert result == {
            "technical_score": 0.0,
            "communication_score": 0.0,
            "experience_score": 0.0,
            "overall_score": 0.0,
        }

    def test_overall_is_weighted_combination(self, make_eval_entry):
        """overall_score must respect WEIGHT_* config (no implicit recalc)."""
        items = [
            make_eval_entry(qtype="technical", relevance=8, clarity=8, depth=8),
            make_eval_entry(qtype="behavioral", relevance=6, clarity=6, depth=6),
        ]
        result = aggregate_scores(items)
        expected_overall = round(
            WEIGHT_TECHNICAL * result["technical_score"]
            + WEIGHT_COMMUNICATION * result["communication_score"]
            + WEIGHT_EXPERIENCE * result["experience_score"],
            2,
        )
        assert result["overall_score"] == expected_overall

    def test_technical_score_uses_only_technical_depth(self, make_eval_entry):
        """A behavioral answer's depth must not influence technical_score."""
        items = [
            make_eval_entry(qtype="technical", depth=9.0),
            make_eval_entry(qtype="behavioral", depth=1.0),  # ignored for technical
        ]
        result = aggregate_scores(items)
        assert result["technical_score"] == 9.0

    def test_technical_score_falls_back_to_all_when_no_technical(self, make_eval_entry):
        """If the interview has zero technical questions, technical_score should
        fall back to mean depth across all answers rather than failing."""
        items = [
            make_eval_entry(qtype="behavioral", depth=8.0),
            make_eval_entry(qtype="situational", depth=6.0),
        ]
        result = aggregate_scores(items)
        assert result["technical_score"] == 7.0  # mean of 8 and 6

    def test_experience_score_uses_only_behavioral_relevance(self, make_eval_entry):
        items = [
            make_eval_entry(qtype="technical", relevance=10.0),  # ignored
            make_eval_entry(qtype="behavioral", relevance=5.0),
            make_eval_entry(qtype="behavioral", relevance=7.0),
        ]
        result = aggregate_scores(items)
        assert result["experience_score"] == 6.0  # mean of 5 and 7

    def test_communication_score_averages_all_clarities(self, make_eval_entry):
        """communication_score should average clarity across ALL question types
        (it's not type-filtered the way technical_score is)."""
        items = [
            make_eval_entry(qtype="technical", clarity=4.0),
            make_eval_entry(qtype="behavioral", clarity=8.0),
        ]
        result = aggregate_scores(items)
        assert result["communication_score"] == 6.0

    def test_scores_are_rounded_to_two_decimals(self, make_eval_entry):
        items = [
            make_eval_entry(qtype="technical", depth=7.333333),
            make_eval_entry(qtype="behavioral", relevance=5.111111),
        ]
        result = aggregate_scores(items)
        for key in ("technical_score", "communication_score", "experience_score", "overall_score"):
            # The number of digits after the decimal point must be ≤ 2.
            assert len(str(result[key]).split(".")[-1]) <= 2


class TestGenerateSummary:
    def test_strong_label_at_high_overall(self, make_eval_entry):
        items = [make_eval_entry(qtype="technical", relevance=9, clarity=9, depth=9)]
        scores = aggregate_scores(items)
        summary = generate_summary(items, scores)
        assert summary["summary"].startswith("Strong candidate")

    def test_weak_label_at_low_overall(self, make_eval_entry):
        items = [make_eval_entry(qtype="technical", relevance=2, clarity=2, depth=2)]
        scores = aggregate_scores(items)
        summary = generate_summary(items, scores)
        assert summary["summary"].startswith("Weak candidate")

    def test_strengths_capped_at_three(self, make_eval_entry):
        """Defensive: even with many strong answers we should not flood the recruiter."""
        items = [
            make_eval_entry(qtype="technical", depth=9.0, evidence="solid example")
            for _ in range(10)
        ]
        scores = aggregate_scores(items)
        summary = generate_summary(items, scores)
        assert len(summary["strengths"]) <= 3

    def test_weaknesses_only_for_low_relevance(self, make_eval_entry):
        items = [
            make_eval_entry(qtype="behavioral", relevance=3.0),  # weak
            make_eval_entry(qtype="behavioral", relevance=8.0),  # strong, ignored
        ]
        scores = aggregate_scores(items)
        summary = generate_summary(items, scores)
        assert len(summary["weaknesses"]) == 1


class TestScoringWeightsInvariant:
    """The product owner has been burned by silent weight drift — these
    invariants are cheap and catch reordering / typo regressions."""

    def test_weights_sum_to_one(self):
        total = WEIGHT_TECHNICAL + WEIGHT_COMMUNICATION + WEIGHT_EXPERIENCE
        assert total == pytest.approx(1.0, abs=1e-9), (
            "Score weights must sum to 1.0 — the overall_score formula assumes "
            "this and a regression would silently rescale every candidate."
        )

    def test_all_weights_positive(self):
        for w in (WEIGHT_TECHNICAL, WEIGHT_COMMUNICATION, WEIGHT_EXPERIENCE):
            assert w > 0
