from pydantic import BaseModel
from typing import Any
from uuid import UUID


class QuestionRead(BaseModel):
    id: UUID
    interview_id: UUID
    order: int
    text: str
    type: str
    expected_signals: Any

    model_config = {"from_attributes": True}
