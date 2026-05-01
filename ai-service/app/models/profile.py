import uuid
from sqlalchemy import Column, String, DateTime, Enum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base


class Profile(Base):
    __tablename__ = "profiles"

    id = Column(UUID(as_uuid=True), primary_key=True)  # FK to auth.users.id (managed by Supabase trigger)
    full_name = Column(String, nullable=False, default="")
    role = Column(Enum("recruiter", "admin", name="user_role"), nullable=False, default="recruiter")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    jobs = relationship("Job", back_populates="recruiter", lazy="select")
