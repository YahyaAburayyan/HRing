import uuid
from sqlalchemy import Column, String, Text, Integer, ForeignKey, DateTime
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base


class JobQuestion(Base):
    __tablename__ = "job_questions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    job_id = Column(UUID(as_uuid=True), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False)
    order = Column(Integer, nullable=False, default=0)
    text = Column(Text, nullable=False)
    type = Column(String, nullable=False, default="behavioral")  # technical | behavioral | situational
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    job = relationship("Job", back_populates="job_questions")
