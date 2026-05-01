import uuid
from sqlalchemy import Column, Float, Text, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID, JSONB, ARRAY
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from sqlalchemy import String
from app.database import Base


class Evaluation(Base):
    __tablename__ = "evaluations"
    __table_args__ = (UniqueConstraint("interview_id"),)

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    interview_id = Column(UUID(as_uuid=True), ForeignKey("interviews.id"), nullable=False, unique=True)
    technical_score = Column(Float, nullable=True)
    communication_score = Column(Float, nullable=True)
    experience_score = Column(Float, nullable=True)
    overall_score = Column(Float, nullable=True)
    summary = Column(Text, nullable=True)
    strengths = Column(ARRAY(String), nullable=False, default=list)
    weaknesses = Column(ARRAY(String), nullable=False, default=list)
    per_question_breakdown = Column(JSONB, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    interview = relationship("Interview", back_populates="evaluation")
