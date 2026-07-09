from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Optional
import datetime

from backend.database import get_db, engine, Base
from backend.config import settings
from backend import models, schemas, auth, agent

# Create Database tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="AI-First CRM - HCP Module API",
    description="Backend services for pharmaceutical representatives to log and track HCP interactions.",
    version="1.0.0"
)

# CORS configuration for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, restrict to React app origin
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Helper function to find or create HCP by name and hospital
def get_or_create_hcp(db: Session, doctor_name: str, hospital: str) -> models.HCP:
    # Perform case-insensitive searches
    hcp = db.query(models.HCP).filter(
        models.HCP.doctor_name.ilike(doctor_name.strip()),
        models.HCP.hospital.ilike(hospital.strip())
    ).first()
    
    if not hcp:
        # Create a new HCP record
        hcp = models.HCP(
            doctor_name=doctor_name.strip(),
            hospital=hospital.strip(),
            specialization="General Practitioner",  # Default placeholder
            city="Metropolitan",                    # Default placeholder
            phone=""
        )
        db.add(hcp)
        db.commit()
        db.refresh(hcp)
    return hcp

# --- AUTH ENDPOINTS ---

@app.post("/auth/register", response_model=schemas.UserResponse, status_code=status.HTTP_201_CREATED)
def register(user_data: schemas.UserCreate, db: Session = Depends(get_db)):
    existing_user = db.query(models.User).filter(models.User.email == user_data.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email address already exists."
        )
    
    hashed_pwd = auth.get_password_hash(user_data.password)
    new_user = models.User(
        full_name=user_data.full_name,
        email=user_data.email,
        password_hash=hashed_pwd
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@app.post("/auth/login", response_model=schemas.Token)
def auth_login(login_data: schemas.UserLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == login_data.email).first()
    if not user or not auth.verify_password(login_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token = auth.create_access_token(data={"sub": user.email})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email
        }
    }

@app.get("/auth/me", response_model=schemas.UserResponse)
def get_current_user_profile(current_user: models.User = Depends(auth.get_current_user)):
    return current_user

# Legacy /login endpoint updated for compatibility
@app.post("/login", response_model=schemas.Token)
def legacy_login(login_data: schemas.UserLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == login_data.email).first()
    if not user or not auth.verify_password(login_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token = auth.create_access_token(data={"sub": user.email})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "name": user.full_name,
            "email": user.email
        }
    }

# --- AI ENDPOINTS ---

@app.post("/chat", response_model=schemas.ChatResponse)
def ai_chat(request: schemas.ChatRequest, current_user: models.User = Depends(auth.get_current_user)):
    try:
        extracted_fields = None
        confidence_scores = None
        
        if request.extracted_so_far:
            extracted_fields = request.extracted_so_far.fields.model_dump()
            confidence_scores = request.extracted_so_far.confidence_scores
            
        result = agent.run_interaction_agent(
            message=request.message,
            chat_history=request.chat_history,
            extracted_so_far=extracted_fields,
            confidence_so_far=confidence_scores
        )
        return result
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error in LangGraph workflow processing: {str(e)}"
        )

@app.post("/extract", response_model=schemas.DirectExtractResponse)
def direct_extract(request: schemas.DirectExtractRequest, current_user: models.User = Depends(auth.get_current_user)):
    try:
        # Runs the extraction node on a clean state
        result = agent.run_interaction_agent(message=request.text)
        return {
            "extracted_fields": result["extracted_fields"]
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error extracting fields: {str(e)}"
        )

# --- HCP ENDPOINTS ---

@app.get("/hcp", response_model=List[schemas.HCPResponse])
def get_hcps(
    search: Optional[str] = None, 
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    query = db.query(models.HCP)
    if search:
        query = query.filter(
            (models.HCP.doctor_name.ilike(f"%{search}%")) |
            (models.HCP.hospital.ilike(f"%{search}%")) |
            (models.HCP.specialization.ilike(f"%{search}%"))
        )
    return query.all()

@app.post("/hcp", response_model=schemas.HCPResponse)
def create_hcp(
    hcp_data: schemas.HCPCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    existing = db.query(models.HCP).filter(
        models.HCP.doctor_name.ilike(hcp_data.doctor_name.strip()),
        models.HCP.hospital.ilike(hcp_data.hospital.strip())
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="HCP with this name and hospital already exists."
        )
        
    db_hcp = models.HCP(**hcp_data.model_dump())
    db.add(db_hcp)
    db.commit()
    db.refresh(db_hcp)
    return db_hcp

# --- INTERACTION ENDPOINTS ---

@app.post("/interaction", response_model=schemas.InteractionResponse)
def create_interaction(
    interaction_data: schemas.InteractionCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    hcp_id = interaction_data.hcp_id
    
    # If hcp_id is not provided, look up or create HCP by doctor_name and hospital
    if not hcp_id:
        if not interaction_data.doctor_name or not interaction_data.hospital:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Either hcp_id or both doctor_name and hospital must be provided."
            )
        hcp = get_or_create_hcp(db, interaction_data.doctor_name, interaction_data.hospital)
        hcp_id = hcp.id
    else:
        # Validate that HCP exists
        hcp = db.query(models.HCP).filter(models.HCP.id == hcp_id).first()
        if not hcp:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"HCP with ID {hcp_id} not found."
            )

    db_interaction = models.Interaction(
        hcp_id=hcp_id,
        meeting_date=interaction_data.meeting_date,
        discussion_summary=interaction_data.discussion_summary,
        products=interaction_data.products,
        feedback=interaction_data.feedback,
        sample_requested=interaction_data.sample_requested,
        followup_date=interaction_data.followup_date,
        notes=interaction_data.notes
    )
    
    db.add(db_interaction)
    db.commit()
    db.refresh(db_interaction)
    return db_interaction

@app.get("/interactions", response_model=List[schemas.InteractionResponse])
def get_interactions(
    search: Optional[str] = None,
    hcp_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    query = db.query(models.Interaction).join(models.HCP)
    
    if hcp_id:
        query = query.filter(models.Interaction.hcp_id == hcp_id)
        
    if search:
        query = query.filter(
            (models.HCP.doctor_name.ilike(f"%{search}%")) |
            (models.HCP.hospital.ilike(f"%{search}%")) |
            (models.Interaction.products.ilike(f"%{search}%")) |
            (models.Interaction.discussion_summary.ilike(f"%{search}%")) |
            (models.Interaction.feedback.ilike(f"%{search}%"))
        )
        
    # Order by date/created_at descending to show recent first
    query = query.order_by(models.Interaction.created_at.desc())
    return query.all()

@app.put("/interaction/{id}", response_model=schemas.InteractionResponse)
def update_interaction(
    id: int,
    interaction_data: schemas.InteractionBase,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    db_interaction = db.query(models.Interaction).filter(models.Interaction.id == id).first()
    if not db_interaction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Interaction with ID {id} not found."
        )
        
    # Update fields
    for key, value in interaction_data.model_dump().items():
        setattr(db_interaction, key, value)
        
    db.commit()
    db.refresh(db_interaction)
    return db_interaction

@app.delete("/interaction/{id}")
def delete_interaction(
    id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    db_interaction = db.query(models.Interaction).filter(models.Interaction.id == id).first()
    if not db_interaction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Interaction with ID {id} not found."
        )
        
    db.delete(db_interaction)
    db.commit()
    return {"detail": "Interaction successfully deleted", "id": id}
