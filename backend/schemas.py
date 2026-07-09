from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional, Dict
from datetime import datetime

# Auth Schemas
class UserCreate(BaseModel):
    full_name: str
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: dict

class TokenData(BaseModel):
    email: Optional[str] = None

# HCP Schemas
class HCPBase(BaseModel):
    doctor_name: str
    specialization: Optional[str] = None
    hospital: str
    city: Optional[str] = None
    phone: Optional[str] = None

class HCPCreate(HCPBase):
    pass

class HCPResponse(HCPBase):
    id: int

    class Config:
        from_attributes = True

# Interaction Schemas
class InteractionBase(BaseModel):
    meeting_date: str
    discussion_summary: str
    products: str  # Comma-separated
    feedback: str
    sample_requested: bool = False
    followup_date: Optional[str] = None
    notes: Optional[str] = None

class InteractionCreate(InteractionBase):
    hcp_id: Optional[int] = None
    doctor_name: Optional[str] = None  # Optional for implicit lookup
    hospital: Optional[str] = None     # Optional for implicit lookup

class InteractionResponse(InteractionBase):
    id: int
    hcp_id: int
    created_at: datetime
    hcp: Optional[HCPResponse] = None

    class Config:
        from_attributes = True

# AI Chat & Extraction Schemas
class AIExtractedFields(BaseModel):
    doctor_name: Optional[str] = Field(None, description="Name of the doctor (e.g. Dr. Ravi)")
    hospital: Optional[str] = Field(None, description="Name of the hospital or clinic (e.g. Apollo Hospital)")
    meeting_date: Optional[str] = Field(None, description="When the meeting occurred (e.g. Today, Yesterday, Last Friday)")
    products: List[str] = Field(default_factory=list, description="List of pharmaceutical products discussed (e.g. CardioPlus, NeuroB)")
    discussion_summary: Optional[str] = Field(None, description="A brief summary of what was discussed with the doctor")
    feedback: Optional[str] = Field(None, description="Feedback from the doctor (e.g. Interested, Requested data, Skeptical)")
    sample_requested: Optional[bool] = Field(None, description="Whether doctor requested product samples")
    followup_date: Optional[str] = Field(None, description="Date or timeframe for the follow-up meeting (e.g. next Tuesday, next Friday)")
    notes: Optional[str] = Field(None, description="Any other additional details or requested follow-up items")

class AIExtractedFieldsWithConfidence(BaseModel):
    fields: AIExtractedFields
    confidence_scores: Dict[str, float] = Field(
        default_factory=dict, 
        description="Confidence scores between 0.0 and 1.0 for each extracted field based on text evidence."
    )

class ChatRequest(BaseModel):
    message: str
    chat_history: List[dict] = []  # List of messages in the format {"role": "user"|"assistant", "content": "text"}
    extracted_so_far: Optional[AIExtractedFieldsWithConfidence] = None

class ChatResponse(BaseModel):
    reply: str
    extracted_fields: AIExtractedFieldsWithConfidence
    missing_fields: List[str]
    is_complete: bool

class DirectExtractRequest(BaseModel):
    text: str

class DirectExtractResponse(BaseModel):
    extracted_fields: AIExtractedFieldsWithConfidence
