import uuid
from sqlalchemy import Column, String, Text, DateTime, Enum, ForeignKey
from sqlalchemy.dialects.postgresql import UUID, ARRAY
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base


class Job(Base):
    __tablename__ = "jobs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    recruiter_id = Column(UUID(as_uuid=True), ForeignKey("profiles.id"), nullable=False)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    required_skills = Column(ARRAY(String), nullable=False, default=list)
    deadline = Column(DateTime(timezone=True), nullable=True)
    status = Column(
        Enum("draft", "active", "closed", name="job_status"),
        nullable=False,
        default="draft",
    )
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    recruiter = relationship("Profile", back_populates="jobs")
    interviews = relationship("Interview", back_populates="job", lazy="select")
    job_questions = relationship(
        "JobQuestion",
        back_populates="job",
        order_by="JobQuestion.order",
        cascade="all, delete-orphan",
        lazy="select",
    )
