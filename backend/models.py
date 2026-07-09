from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
import datetime
from backend.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(100), nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

class HCP(Base):
    __tablename__ = "hcps"

    id = Column(Integer, primary_key=True, index=True)
    doctor_name = Column(String(100), nullable=False, index=True)
    specialization = Column(String(100), nullable=True)
    hospital = Column(String(100), nullable=False, index=True)
    city = Column(String(100), nullable=True)
    phone = Column(String(20), nullable=True)

    # Relationship to interactions
    interactions = relationship("Interaction", back_populates="hcp", cascade="all, delete-orphan")

class Interaction(Base):
    __tablename__ = "interactions"

    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(Integer, ForeignKey("hcps.id", ondelete="CASCADE"), nullable=False)
    meeting_date = Column(String(50), nullable=False)  # Stored as string to support both relative and formatted dates
    discussion_summary = Column(Text, nullable=False)
    products = Column(String(255), nullable=False)      # Comma-separated product names (e.g. "CardioPlus, NeuroB")
    feedback = Column(String(255), nullable=False)
    sample_requested = Column(Boolean, default=False)
    followup_date = Column(String(50), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationship to HCP
    hcp = relationship("HCP", back_populates="interactions")
