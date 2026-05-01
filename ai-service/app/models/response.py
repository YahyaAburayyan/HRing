import uuid
from sqlalchemy import Column, String, Text, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base


class Response(Base):
    __tablename__ = "responses"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    question_id = Column(UUID(as_uuid=True), ForeignKey("questions.id"), nullable=False)
    video_url = Column(String, nullable=True)        # R2/MinIO object key
    transcript = Column(Text, nullable=True)         # Whisper output
    text_answer = Column(Text, nullable=True)        # accessibility fallback
    submitted_at = Column(DateTime(timezone=True), nullable=True, server_default=func.now())

    # Per-answer evaluation fields (populated by evaluator service)
    relevance_score = Column(String, nullable=True)   # stored as JSON string {"score": x, "justification": "..."}
    clarity_score = Column(String, nullable=True)
    depth_score = Column(String, nullable=True)
    evidence = Column(Text, nullable=True)
    justification = Column(Text, nullable=True)

    question = relationship("Question", back_populates="responses")
