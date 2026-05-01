import uuid
from sqlalchemy import Column, String, Text, Integer, ForeignKey
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
from app.database import Base


class Question(Base):
    __tablename__ = "questions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    interview_id = Column(UUID(as_uuid=True), ForeignKey("interviews.id"), nullable=False)
    order = Column(Integer, nullable=False)
    text = Column(Text, nullable=False)
    type = Column(String, nullable=False)            # technical | behavioral | situational
    expected_signals = Column(JSONB, nullable=False, default=list)  # rubric for evaluator

    interview = relationship("Interview", back_populates="questions")
    responses = relationship("Response", back_populates="question", lazy="select")
