from pydantic import BaseModel, EmailStr, Field
from typing import Literal, Optional, Any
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


class TextAnswerSubmit(BaseModel):
    text: str = Field(..., min_length=1)
