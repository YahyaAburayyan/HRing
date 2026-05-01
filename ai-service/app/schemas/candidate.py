from pydantic import BaseModel, EmailStr
from typing import Optional, Any
from uuid import UUID
from datetime import datetime


class CandidateRead(BaseModel):
    id: UUID
    full_name: str
    email: str
    resume_url: Optional[str]
    parsed_resume: Optional[Any]
    created_at: datetime

    model_config = {"from_attributes": True}
