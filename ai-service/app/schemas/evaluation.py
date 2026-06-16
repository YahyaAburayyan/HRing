from pydantic import BaseModel
from typing import Optional, Any
from uuid import UUID
from datetime import datetime


class EvaluationRead(BaseModel):
    id: UUID
    interview_id: UUID
    technical_score: Optional[float]
    communication_score: Optional[float]
    experience_score: Optional[float]
    overall_score: Optional[float]
    summary: Optional[str]
    strengths: list[str]
    weaknesses: list[str]
    per_question_breakdown: Any
    created_at: datetime

    model_config = {"from_attributes": True}


class CandidateResult(BaseModel):
    interview_id: UUID
    candidate_id: Optional[UUID]
    candidate_full_name: Optional[str]
    candidate_email: Optional[str]
    resume_url: Optional[str]
    processing_status: str
    submitted_at: Optional[datetime]
    overall_score: Optional[float]
    technical_score: Optional[float]
    communication_score: Optional[float]
    experience_score: Optional[float]
    summary: Optional[str]
    strengths: list[str]
    weaknesses: list[str]
    per_question_breakdown: Any


class FunnelStage(BaseModel):
    name: str
    count: int
    pct_of_invited: float


class AdminStats(BaseModel):
    total_recruiters: int
    total_jobs: int
    total_jobs_active: int
    total_jobs_closed: int
    total_interviews: int
    total_interviews_submitted: int
    total_interviews_evaluated: int
    average_overall_score: Optional[float]
    # Conversion funnel: invited → started → submitted → evaluated. Each stage
    # also carries its % of the prior stage so the recruiter sees the drop-off.
    funnel: list[FunnelStage] = []
