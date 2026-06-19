from pydantic import BaseModel, Field
from typing import Optional
from uuid import UUID
from datetime import datetime


class InterviewStart(BaseModel):
    full_name: str = Field(..., min_length=1)
    email: str
    consent_accepted: bool = Field(..., description="Must be true to proceed")


class InterviewRead(BaseModel):
    id: UUID
    job_id: UUID
    candidate_id: Optional[UUID]
    invitation_token: str
    status: str
    processing_status: str
    consent_accepted_at: Optional[datetime]
    started_at: Optional[datetime]
    submitted_at: Optional[datetime]

    model_config = {"from_attributes": True}


class InterviewWithDetails(InterviewRead):
    job_title: Optional[str] = None
    job_description: Optional[str] = None
    candidate_full_name: Optional[str] = None
    candidate_email: Optional[str] = None
    overall_score: Optional[float] = None
    # Non-fatal AI-prep failures the candidate UI can show as banners. Values:
    # "resume_parse_failed", "questions_fallback". Empty list when prep was clean.
    prep_warnings: list[str] = []


class TextAnswerSubmit(BaseModel):
    text: str = Field(..., min_length=1)
