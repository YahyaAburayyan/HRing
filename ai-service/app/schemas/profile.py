from pydantic import BaseModel
from typing import Literal
from uuid import UUID
from datetime import datetime


class ProfileRead(BaseModel):
    id: UUID
    full_name: str
    role: Literal["recruiter", "admin"]
    created_at: datetime

    model_config = {"from_attributes": True}
