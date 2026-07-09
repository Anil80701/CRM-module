from backend.database import SessionLocal, engine, Base
from backend.models import User, HCP, Interaction
from backend.auth import get_password_hash
import datetime

def seed_db():
    # Make sure tables exist
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # 1. Create a Default Rep User
        rep_email = "rep@crm.com"
        existing_user = db.query(User).filter(User.email == rep_email).first()
        
        if not existing_user:
            user = User(
                full_name="Alex Rep",
                email=rep_email,
                password_hash=get_password_hash("password123")
            )
            db.add(user)
            db.commit()
            print("Successfully seeded representative user: rep@crm.com / password123")
        else:
            print("Representative user rep@crm.com already exists.")
            
        # 2. Create Healthcare Professionals (HCPs)
        hcp_data = [
            {
                "doctor_name": "Dr. Ravi Shekhar",
                "specialization": "Cardiology",
                "hospital": "Apollo Hospital",
                "city": "Chennai",
                "phone": "+91-98765-43210"
            },
            {
                "doctor_name": "Dr. Ananya Sen",
                "specialization": "Oncology",
                "hospital": "Max Super Speciality",
                "city": "New Delhi",
                "phone": "+91-87654-32109"
            },
            {
                "doctor_name": "Dr. George Thomas",
                "specialization": "Neurology",
                "hospital": "Fortis Hospital",
                "city": "Bangalore",
                "phone": "+91-76543-21098"
            },
            {
                "doctor_name": "Dr. Meera Nair",
                "specialization": "Pediatrics",
                "hospital": "Aster Medcity",
                "city": "Kochi",
                "phone": "+91-65432-10987"
            },
            {
                "doctor_name": "Dr. Aditya Roy",
                "specialization": "Endocrinology",
                "hospital": "Mount Sinai Medical Center",
                "city": "Mumbai",
                "phone": "+91-54321-09876"
            }
        ]
        
        seeded_hcps = []
        for h_info in hcp_data:
            existing_hcp = db.query(HCP).filter(
                HCP.doctor_name == h_info["doctor_name"],
                HCP.hospital == h_info["hospital"]
            ).first()
            
            if not existing_hcp:
                hcp = HCP(**h_info)
                db.add(hcp)
                db.commit()
                db.refresh(hcp)
                seeded_hcps.append(hcp)
            else:
                seeded_hcps.append(existing_hcp)
                
        print(f"Successfully seeded/verified {len(seeded_hcps)} HCPs.")

        # 3. Create Sample Interactions
        interactions_data = [
            {
                "hcp_id": seeded_hcps[0].id,  # Dr. Ravi Shekhar
                "meeting_date": "Yesterday",
                "discussion_summary": "Discussed clinical trials of CardioPlus 10mg tablets. Shared efficacy brochures and explained reduced cardiovascular risk indices.",
                "products": "CardioPlus",
                "feedback": "Highly interested, requested more information on renal side effects",
                "sample_requested": True,
                "followup_date": "Next Tuesday",
                "notes": "Bring side-effect clinical data sheets and deliver 3 sample packs."
            },
            {
                "hcp_id": seeded_hcps[2].id,  # Dr. George Thomas
                "meeting_date": "Last Thursday",
                "discussion_summary": "Introduced NeuroB capsules for neuropathic pain. Outlined nerve regeneration studies.",
                "products": "NeuroB",
                "feedback": "Neutral, doctor was busy but receptive",
                "sample_requested": False,
                "followup_date": "In two weeks",
                "notes": "Send research paper links on NeuroB efficacy via email."
            },
            {
                "hcp_id": seeded_hcps[4].id,  # Dr. Aditya Roy
                "meeting_date": "2026-07-03",
                "discussion_summary": "Presented Glucosafe injection profiles. Reviewed dosage guidelines and comparative outcomes against generic Metformin.",
                "products": "Glucosafe, Metformin",
                "feedback": "Positive, doctor was happy with the dosage flexibility",
                "sample_requested": True,
                "followup_date": "Next Monday",
                "notes": "Deliver 2 starter kits of Glucosafe and check feedback."
            }
        ]

        # Check if interactions are already seeded
        existing_count = db.query(Interaction).count()
        if existing_count == 0:
            for item in interactions_data:
                # Offset created_at slightly to model historical logs
                created_at_time = datetime.datetime.utcnow() - datetime.timedelta(days=2)
                interaction = Interaction(
                    hcp_id=item["hcp_id"],
                    meeting_date=item["meeting_date"],
                    discussion_summary=item["discussion_summary"],
                    products=item["products"],
                    feedback=item["feedback"],
                    sample_requested=item["sample_requested"],
                    followup_date=item["followup_date"],
                    notes=item["notes"],
                    created_at=created_at_time
                )
                db.add(interaction)
            db.commit()
            print("Successfully seeded sample interaction history.")
        else:
            print(f"Interaction history already has {existing_count} records.")
            
    except Exception as e:
        print(f"Error seeding database: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    seed_db()
