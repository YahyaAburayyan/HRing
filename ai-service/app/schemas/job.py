from pydantic import BaseModel, Field
from typing import Literal, Optional
from uuid import UUID
from datetime import datetime


class JobCreate(BaseModel):
    title: str = Field(..., min_length=1)
    description: str = Field(..., min_length=1)
    required_skills: list[str] = Field(default_factory=list)
    deadline: Optional[datetime] = None
    status: Literal["draft", "active", "closed"] = "draft"


class JobUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    required_skills: Optional[list[str]] = None
    deadline: Optional[datetime] = None
    status: Optional[Literal["draft", "active", "closed"]] = None


class JobRead(BaseModel):
    id: UUID
    recruiter_id: UUID
    title: str
    description: str
    required_skills: list[str]
    deadline: Optional[datetime]
    status: str
    created_at: datetime
    candidate_count: int = 0

    model_config = {"from_attributes": True}


class InvitationRead(BaseModel):
    token: str
    url: str
    interview_id: UUID
