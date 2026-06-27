from pydantic import BaseModel, Field, model_validator
from typing import Literal, Optional
from uuid import UUID
from datetime import datetime


class JobCreate(BaseModel):
    title: str = Field(..., min_length=1)
    description: str = Field(..., min_length=1)
    required_skills: list[str] = Field(default_factory=list)
    deadline: Optional[datetime] = None
    salary_min: Optional[int] = Field(default=None, ge=0)
    salary_max: Optional[int] = Field(default=None, ge=0)
    status: Literal["draft", "active", "closed"] = "draft"
    # Per-job scoring weights. Stored as fractions; any positive triple is
    # accepted and normalized to sum to 1.0 (so 40/30/30 or 0.4/0.3/0.3 both work).
    weight_technical: float = Field(default=0.4, ge=0)
    weight_communication: float = Field(default=0.3, ge=0)
    weight_experience: float = Field(default=0.3, ge=0)

    @model_validator(mode="after")
    def _check_salary_range(self):
        if self.salary_min is not None and self.salary_max is not None and self.salary_min > self.salary_max:
            raise ValueError("salary_min cannot exceed salary_max")
        return self

    @model_validator(mode="after")
    def _normalize_weights(self):
        total = self.weight_technical + self.weight_communication + self.weight_experience
        if total <= 0:
            raise ValueError("scoring weights must sum to a positive value")
        self.weight_technical /= total
        self.weight_communication /= total
        self.weight_experience /= total
        return self


class JobUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    required_skills: Optional[list[str]] = None
    deadline: Optional[datetime] = None
    salary_min: Optional[int] = Field(default=None, ge=0)
    salary_max: Optional[int] = Field(default=None, ge=0)
    status: Optional[Literal["draft", "active", "closed"]] = None
    weight_technical: Optional[float] = Field(default=None, ge=0)
    weight_communication: Optional[float] = Field(default=None, ge=0)
    weight_experience: Optional[float] = Field(default=None, ge=0)

    @model_validator(mode="after")
    def _normalize_weights(self):
        w = [self.weight_technical, self.weight_communication, self.weight_experience]
        provided = [x for x in w if x is not None]
        if not provided:
            return self
        if len(provided) != 3:
            raise ValueError("provide all three scoring weights together")
        total = sum(provided)
        if total <= 0:
            raise ValueError("scoring weights must sum to a positive value")
        self.weight_technical /= total
        self.weight_communication /= total
        self.weight_experience /= total
        return self


class JobRead(BaseModel):
    id: UUID
    recruiter_id: UUID
    title: str
    description: str
    required_skills: list[str]
    deadline: Optional[datetime]
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    status: str
    weight_technical: float = 0.4
    weight_communication: float = 0.3
    weight_experience: float = 0.3
    created_at: datetime
    candidate_count: int = 0

    model_config = {"from_attributes": True}


class InvitationCreate(BaseModel):
    """Optional candidate-side info. When `candidate_email` is supplied the
    server emails the invite link automatically (otherwise the recruiter is
    expected to share the returned URL out-of-band)."""
    candidate_email: Optional[str] = None
    candidate_name: Optional[str] = None


class InvitationRead(BaseModel):
    token: str
    url: str
    interview_id: UUID
    emailed: bool = False


class BulkInvitationRequest(BaseModel):
    count: int = Field(..., ge=1, le=50, description="How many invitation links to mint at once")


class BulkInvitationResponse(BaseModel):
    invitations: list[InvitationRead]
