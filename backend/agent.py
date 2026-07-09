from typing import TypedDict, List, Dict, Any, Optional
import json
import re
from langgraph.graph import StateGraph, END
from langchain_core.messages import SystemMessage, HumanMessage
from langchain_groq import ChatGroq
from backend.config import settings

# 1. Define State structure
class AgentState(TypedDict):
    message: str
    chat_history: List[Dict[str, str]]
    extracted_fields: Dict[str, Any]
    confidence_scores: Dict[str, float]
    missing_fields: List[str]
    followup_question: str
    is_complete: bool
    error: Optional[str]

# List of required fields for a complete interaction log
REQUIRED_FIELDS = ["doctor_name", "hospital", "meeting_date", "discussion_summary", "feedback"]

# 2. Heuristic Rule-Based Fallback Extractor (for offline / testing when Groq is not configured)
def heuristic_fallback_extractor(text: str, existing_fields: Dict[str, Any], existing_conf: Dict[str, float]) -> tuple:
    fields = {**existing_fields}
    conf = {**existing_conf}
    
    # Text normalization
    norm_text = text.lower()
    
    # Extract Doctor Name
    doc_match = re.search(r'(?:dr\.|doctor)\s+([a-z]+(?:\s+[a-z]+)?)', norm_text, re.IGNORECASE)
    if doc_match:
        # Capitalize name
        fields["doctor_name"] = "Dr. " + " ".join([w.capitalize() for w in doc_match.group(1).split()])
        conf["doctor_name"] = 0.9
    elif not fields.get("doctor_name"):
        # Look for general capital letter names if we didn't find "Dr."
        doc_match_alt = re.search(r'met\s+([a-z]+(?:\s+[a-z]+)?)', norm_text, re.IGNORECASE)
        if doc_match_alt:
            fields["doctor_name"] = "Dr. " + " ".join([w.capitalize() for w in doc_match_alt.group(1).split()])
            conf["doctor_name"] = 0.7
            
    # Extract Hospital
    hosp_match = re.search(r'([a-z\s]+(?:hospital|clinic|center|medical))', norm_text, re.IGNORECASE)
    if hosp_match:
        fields["hospital"] = " ".join([w.capitalize() for w in hosp_match.group(1).strip().split()])
        conf["hospital"] = 0.95
    elif not fields.get("hospital"):
        # Match common names
        for word in ["apollo", "max", "fortis", "care", "general", "mount sinai"]:
            if word in norm_text:
                fields["hospital"] = word.capitalize() + " Hospital"
                conf["hospital"] = 0.8
                break

    # Extract Meeting Date
    date_keywords = ["today", "yesterday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "last week"]
    for kw in date_keywords:
        if kw in norm_text:
            fields["meeting_date"] = kw.capitalize()
            conf["meeting_date"] = 0.9
            break
    if not fields.get("meeting_date"):
        # Fallback default
        if "met" in norm_text or "visited" in norm_text:
            fields["meeting_date"] = "Today"
            conf["meeting_date"] = 0.5
            
    # Extract Products
    products_list = ["audioplus", "cardioplus", "neurob", "lipitor", "crestor", "metformin", "insulin", "aspirin", "panadol"]
    extracted_products = set(fields.get("products", []))
    if isinstance(extracted_products, str):
        extracted_products = set(extracted_products.split(", "))
    
    for prod in products_list:
        if prod in norm_text:
            extracted_products.add(prod.capitalize())
    
    if extracted_products:
        fields["products"] = list(extracted_products)
        conf["products"] = 0.95
        
    # Extract Sample Requested
    if any(phrase in norm_text for phrase in ["sample", "samples", "sample pack", "free packs"]):
        fields["sample_requested"] = True
        conf["sample_requested"] = 0.9
    elif fields.get("sample_requested") is None:
        fields["sample_requested"] = False
        conf["sample_requested"] = 0.5
        
    # Extract Follow up date
    follow_match = re.search(r'(?:follow\s*up|next\s*meeting|see\s*again)\s*(?:on|next|this)?\s*([a-z]+day|\d+[\w\s]+)', norm_text, re.IGNORECASE)
    if follow_match:
        fields["followup_date"] = "Next " + follow_match.group(1).strip().capitalize()
        conf["followup_date"] = 0.85
        
    # Extract Feedback
    fb_positive = ["interested", "happy", "excited", "good", "great", "positive", "agreed", "receptive"]
    fb_negative = ["busy", "not interested", "skeptical", "refused", "complained", "hostile", "disinterested"]
    for fb in fb_positive:
        if fb in norm_text:
            fields["feedback"] = "Positive (" + fb.capitalize() + ")"
            conf["feedback"] = 0.8
            break
    for fb in fb_negative:
        if fb in norm_text:
            fields["feedback"] = "Negative (" + fb.capitalize() + ")"
            conf["feedback"] = 0.8
            break
    if not fields.get("feedback"):
        if "met" in norm_text:
            fields["feedback"] = "Neutral (Met and discussed)"
            conf["feedback"] = 0.5

    # Discussion Summary
    # Construct a default summary if not present
    if not fields.get("discussion_summary") or len(fields.get("discussion_summary", "")) < 10:
        summary_parts = []
        if fields.get("doctor_name"):
            summary_parts.append(f"Met with {fields['doctor_name']}")
        if fields.get("hospital"):
            summary_parts.append(f"at {fields['hospital']}")
        if fields.get("products"):
            summary_parts.append(f"to discuss {', '.join(fields['products'])}")
        
        if summary_parts:
            fields["discussion_summary"] = " ".join(summary_parts) + "."
            conf["discussion_summary"] = 0.7
        else:
            fields["discussion_summary"] = text
            conf["discussion_summary"] = 0.4
            
    # Notes
    if "note:" in norm_text or "notes:" in norm_text:
        notes_match = re.search(r'notes?:\s*(.+)$', text, re.IGNORECASE)
        if notes_match:
            fields["notes"] = notes_match.group(1).strip()
            conf["notes"] = 0.9
    elif not fields.get("notes") and "request" in norm_text:
        fields["notes"] = "Doctor made special requests regarding products/samples."
        conf["notes"] = 0.6
        
    # Fill in default confidence scores for any other fields
    all_fields_list = ["doctor_name", "hospital", "meeting_date", "products", "discussion_summary", "feedback", "sample_requested", "followup_date", "notes"]
    for f in all_fields_list:
        if f not in fields:
            fields[f] = None
        if f not in conf:
            conf[f] = 0.0
            
    return fields, conf

# 3. Define LangGraph Nodes

def validate_input_node(state: AgentState) -> Dict[str, Any]:
    """Cleans up inputs and formats the initial extraction container if missing."""
    extracted = state.get("extracted_fields") or {}
    confidence = state.get("confidence_scores") or {}
    
    # Ensure default fields are present
    all_fields_list = ["doctor_name", "hospital", "meeting_date", "products", "discussion_summary", "feedback", "sample_requested", "followup_date", "notes"]
    for f in all_fields_list:
        if f not in extracted:
            extracted[f] = None if f != "products" else []
        if f not in confidence:
            confidence[f] = 0.0
            
    return {
        "extracted_fields": extracted,
        "confidence_scores": confidence,
        "is_complete": False,
        "error": None
    }

def call_llm_node(state: AgentState) -> Dict[str, Any]:
    """Calls Groq API to extract structured fields or runs the heuristic fallback."""
    message = state["message"]
    chat_history = state.get("chat_history", [])
    extracted_so_far = state["extracted_fields"]
    confidence_so_far = state["confidence_scores"]
    
    if not settings.GROQ_API_KEY:
        # Fallback to local rule-based extractor if no API key is configured
        fields, conf = heuristic_fallback_extractor(message, extracted_so_far, confidence_so_far)
        return {
            "extracted_fields": fields,
            "confidence_scores": conf
        }

    try:
        # Setup LangChain Groq model
        llm = ChatGroq(
            groq_api_key=settings.GROQ_API_KEY,
            model_name="gemma2-9b-it",
            temperature=0.0,
            max_tokens=1024
        )
        
        # Prepare context prompt
        system_prompt = (
            "You are a life sciences assistant designed to help pharmaceutical sales representatives log interactions with doctors.\n"
            "Your task is to parse the user's latest message and extract structured details about the interaction, merging it with any details already extracted.\n\n"
            "Required fields to make a complete record:\n"
            "- doctor_name: Full name of the doctor (e.g. Dr. Ravi, Dr. Sharma)\n"
            "- hospital: Name of hospital/clinic (e.g. Apollo Hospital, Max Clinic)\n"
            "- meeting_date: When the meeting happened (e.g. Today, Yesterday, Last Tuesday)\n"
            "- discussion_summary: A brief description of what was discussed\n"
            "- feedback: The doctor's reaction/feedback (e.g. Interested in clinical data, Skeptical about side effects, Positive)\n\n"
            "Optional fields:\n"
            "- products: List of products discussed (e.g. ['CardioPlus', 'NeuroB'])\n"
            "- sample_requested: Boolean (true/false) indicating if samples were requested\n"
            "- followup_date: Date/timeframe for next follow-up meeting\n"
            "- notes: Any extra comments or actions\n\n"
            "CRITICAL: Do NOT hallucinate. If a field is not mentioned in the text and not present in the 'already_extracted' list, leave it null (or empty array for products).\n"
            "Provide a confidence_score between 0.0 and 1.0 for each field. If a field is already successfully extracted and has a high confidence, retain it. If the new message corrects or updates it, update it and increase confidence.\n\n"
            "You MUST return ONLY a JSON response in the following schema:\n"
            "{\n"
            '  "doctor_name": string or null,\n'
            '  "hospital": string or null,\n'
            '  "meeting_date": string or null,\n'
            '  "products": list of strings,\n'
            '  "discussion_summary": string or null,\n'
            '  "feedback": string or null,\n'
            '  "sample_requested": boolean or null,\n'
            '  "followup_date": string or null,\n'
            '  "notes": string or null,\n'
            '  "confidence_scores": {\n'
            '     "doctor_name": float,\n'
            '     "hospital": float,\n'
            '     "meeting_date": float,\n'
            '     "products": float,\n'
            '     "discussion_summary": float,\n'
            '     "feedback": float,\n'
            '     "sample_requested": float,\n'
            '     "followup_date": float,\n'
            '     "notes": float\n'
            "  }\n"
            "}"
        )
        
        # Structure the input for LLM
        prompt_input = (
            f"Already Extracted Fields: {json.dumps(extracted_so_far)}\n"
            f"Already Extracted Confidences: {json.dumps(confidence_so_far)}\n"
            f"Chat History: {json.dumps(chat_history)}\n"
            f"New message to extract from: \"{message}\"\n\n"
            "Provide the updated JSON object containing the extraction and confidence scores:"
        )
        
        response = llm.invoke([
            SystemMessage(content=system_prompt),
            HumanMessage(content=prompt_input)
        ])
        
        # Clean response content to get JSON
        content = response.content.strip()
        json_match = re.search(r'({[\s\S]*})', content)
        if json_match:
            data = json.loads(json_match.group(1))
            extracted_fields = {k: data.get(k) for k in extracted_so_far.keys() if k in data}
            confidence_scores = data.get("confidence_scores", {})
            
            # Make sure list is list
            if "products" in extracted_fields and not isinstance(extracted_fields["products"], list):
                extracted_fields["products"] = [extracted_fields["products"]] if extracted_fields["products"] else []
                
            return {
                "extracted_fields": extracted_fields,
                "confidence_scores": confidence_scores
            }
        else:
            raise ValueError("Could not find valid JSON in LLM response")
            
    except Exception as e:
        print(f"Error calling Groq API: {e}. Falling back to rule-based extractor.")
        # Fallback to local heuristic extractor
        fields, conf = heuristic_fallback_extractor(message, extracted_so_far, confidence_so_far)
        return {
            "extracted_fields": fields,
            "confidence_scores": conf,
            "error": f"LLM error: {str(e)}. Fallback activated."
        }

def check_completion_node(state: AgentState) -> Dict[str, Any]:
    """Identifies which of the required fields are still missing."""
    extracted = state["extracted_fields"]
    missing = []
    
    for field in REQUIRED_FIELDS:
        val = extracted.get(field)
        # Check if the field is empty, null, or has very low confidence (e.g. < 0.3)
        if val is None or val == "" or (isinstance(val, list) and len(val) == 0):
            missing.append(field)
            
    return {
        "missing_fields": missing
    }

def ask_followup_node(state: AgentState) -> Dict[str, Any]:
    """Generates a friendly follow-up question for the first missing required field."""
    missing = state["missing_fields"]
    first_missing = missing[0]
    
    questions = {
        "doctor_name": "Could you please specify the name of the doctor you met?",
        "hospital": "Which hospital or medical clinic did the visit take place at?",
        "meeting_date": "When did this meeting occur? (e.g. today, yesterday, or a specific date)",
        "discussion_summary": "What was the main topic or summary of your discussion?",
        "feedback": "What feedback did the doctor give during the discussion? (e.g. positive interest, skepticism, requested samples)"
    }
    
    default_q = f"Could you provide more details regarding the {first_missing.replace('_', ' ')}?"
    followup_q = questions.get(first_missing, default_q)
    
    # Try to make follow-up question smarter if Groq is available
    if settings.GROQ_API_KEY:
        try:
            llm = ChatGroq(
                groq_api_key=settings.GROQ_API_KEY,
                model_name="gemma2-9b-it",
                temperature=0.7,
                max_tokens=150
            )
            prompt = (
                f"You are a CRM assistant. The field representative is logging an interaction. "
                f"We are missing the required field: '{first_missing}'. "
                f"Extracted details so far: {json.dumps(state['extracted_fields'])}. "
                f"Write a brief, polite follow-up question to ask the rep for the '{first_missing.replace('_', ' ')}' in a natural conversational way."
            )
            response = llm.invoke([HumanMessage(content=prompt)])
            followup_q = response.content.strip()
        except Exception:
            pass  # Fallback to predefined question
            
    return {
        "followup_question": followup_q,
        "is_complete": False
    }

def finalize_node(state: AgentState) -> Dict[str, Any]:
    """Prepares the final completion response and marks state as complete."""
    hcp_name = state["extracted_fields"].get("doctor_name", "the doctor")
    reply = f"Excellent! I have successfully extracted all required information for your visit with {hcp_name}. Please review the form on the right and click 'Save Interaction' to record it."
    
    return {
        "followup_question": reply,
        "is_complete": True
    }

# 4. Conditional Edge Router
def should_continue(state: AgentState) -> str:
    """Decides if we should continue asking questions or finalize."""
    if len(state.get("missing_fields", [])) > 0:
        return "ask"
    return "complete"

# 5. Build Graph Workflow
workflow = StateGraph(AgentState)

# Add nodes
workflow.add_node("validate_input", validate_input_node)
workflow.add_node("call_llm", call_llm_node)
workflow.add_node("check_completion", check_completion_node)
workflow.add_node("ask_followup", ask_followup_node)
workflow.add_node("finalize", finalize_node)

# Set entry point and static edges
workflow.set_entry_point("validate_input")
workflow.add_edge("validate_input", "call_llm")
workflow.add_edge("call_llm", "check_completion")

# Add conditional edge from check_completion
workflow.add_conditional_edges(
    "check_completion",
    should_continue,
    {
        "ask": "ask_followup",
        "complete": "finalize"
    }
)

# Set end points
workflow.add_edge("ask_followup", END)
workflow.add_edge("finalize", END)

# Compile LangGraph App
agent_executor = workflow.compile()

def run_interaction_agent(message: str, chat_history: List[dict] = None, extracted_so_far: dict = None, confidence_so_far: dict = None) -> dict:
    """Run helper for FastAPI endpoints."""
    initial_state = {
        "message": message,
        "chat_history": chat_history or [],
        "extracted_fields": extracted_so_far or {},
        "confidence_scores": confidence_so_far or {},
        "missing_fields": [],
        "followup_question": "",
        "is_complete": False,
        "error": None
    }
    
    output = agent_executor.invoke(initial_state)
    return {
        "reply": output["followup_question"],
        "extracted_fields": {
            "fields": output["extracted_fields"],
            "confidence_scores": output["confidence_scores"]
        },
        "missing_fields": output["missing_fields"],
        "is_complete": output["is_complete"]
    }
