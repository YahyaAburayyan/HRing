import uuid
from sqlalchemy import Column, String, DateTime, Enum, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base


class Interview(Base):
    __tablename__ = "interviews"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    job_id = Column(UUID(as_uuid=True), ForeignKey("jobs.id"), nullable=False)
    candidate_id = Column(UUID(as_uuid=True), ForeignKey("candidates.id"), nullable=True)
    invitation_token = Column(String, unique=True, nullable=False)
    status = Column(
        Enum("not_started", "in_progress", "submitted", "expired", "failed", name="interview_status"),
        nullable=False,
        default="not_started",
    )
    consent_accepted_at = Column(DateTime(timezone=True), nullable=True)
    started_at = Column(DateTime(timezone=True), nullable=True)
    submitted_at = Column(DateTime(timezone=True), nullable=True)
    processing_status = Column(
        Enum("pending", "done", "failed", name="processing_status"),
        nullable=False,
        default="pending",
    )

    job = relationship("Job", back_populates="interviews")
    candidate = relationship("Candidate", back_populates="interviews")
    questions = relationship("Question", back_populates="interview", lazy="select", order_by="Question.order")
    evaluation = relationship("Evaluation", back_populates="interview", uselist=False)
