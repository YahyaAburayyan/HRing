from datetime import datetime
from uuid import UUID
from typing import Literal
from pydantic import BaseModel, field_validator


class JobQuestionCreate(BaseModel):
    text: str
    type: Literal["technical", "behavioral", "situational"] = "behavioral"

    @field_validator("text")
    @classmethod
    def text_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Question text cannot be empty")
        return v.strip()


class JobQuestionRead(BaseModel):
    id: UUID
    job_id: UUID
    order: int
    text: str
    type: str
    created_at: datetime

    model_config = {"from_attributes": True}
