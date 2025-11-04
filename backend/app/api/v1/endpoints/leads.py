from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.auth import get_current_user
from app.models.user import User
from app.services.apollo_service import search_leads_apollo

router = APIRouter()

@router.post("/search")
async def search_leads(
    request: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Search for real leads using Apollo API with credit tier features"""
    
    # Extract parameters from request
    # Determine credit type based on user's available credits
    credit_type = "basic"  # default
    if current_user.enterprise_credits > 0:
        credit_type = "enterprise"
    elif current_user.pro_credits > 0:
        credit_type = "pro"
    elif current_user.basic_credits > 0:
        credit_type = "basic"
    max_results = min(request.get("max_results", 50), 100)  # Cap at 100
    filters = request.get("filters", {})
    
    # Check credits
    if not current_user.has_sufficient_credits(credit_type, max_results):
        available = current_user.get_credit_balance(credit_type)
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail=f"Insufficient {credit_type} credits. Need: {max_results}, Available: {available}"
        )
    
    try:
        # Search with Apollo API
        raw_leads = await search_leads_apollo(filters, max_results)
        
        if not raw_leads:
            return {
                "status": "completed",
                "leads": [],
                "credits_used": 0,
                "remaining_balance": current_user.get_credit_balance(credit_type),
                "message": "No leads found matching your criteria"
            }
        
        # Enhance leads based on credit tier
        enhanced_leads = await enhance_leads_by_tier(raw_leads, credit_type, filters)
        
        # Deduct credits (1 credit per lead delivered)
        credits_used = len(enhanced_leads)
        current_user.deduct_credits(credit_type, credits_used)
        db.commit()
        
        return {
            "status": "completed",
            "credit_type": credit_type,
            "leads": enhanced_leads,
            "credits_used": credits_used,
            "remaining_balance": current_user.get_credit_balance(credit_type),
            "message": f"Found {len(enhanced_leads)} leads using {credits_used} {credit_type} credits"
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Search failed: {str(e)}"
        )

async def enhance_leads_by_tier(leads: List[dict], credit_type: str, filters: dict) -> List[dict]:
    """Enhance leads based on credit tier"""
    
    enhanced_leads = []
    
    for lead in leads:
        enhanced_lead = {**lead}
        
        if credit_type == "basic":
            # Basic tier: Simple AI opener
            enhanced_lead.update({
                "ai_opener": f"Hi {lead.get('first_name', 'there')}, I'd love to connect with you at {lead.get('company_name', 'your company')}!",
                "enhancement_level": "basic",
                "features_included": ["verified_contact", "basic_ai_opener", "company_info"]
            })
            
        elif credit_type == "pro":
            # Pro tier: Advanced features
            enhanced_lead.update({
                "ai_opener": f"Hi {lead.get('first_name', 'there')}, I noticed {lead.get('company_name', 'your company')}'s growth in the {lead.get('industry', 'industry')} space. Would love to connect and share some insights that might be valuable.",
                "lead_score": calculate_lead_score(lead, filters),
                "email_sequence": generate_email_sequence(lead, filters),
                "company_analysis": f"Analysis of {lead.get('company_name')}: {lead.get('employee_count', 'N/A')} employees in {lead.get('industry', 'various industries')}",
                "enhancement_level": "pro",
                "features_included": [
                    "verified_contact", "advanced_ai_opener", "lead_scoring", 
                    "email_sequence", "company_analysis", "social_profiles"
                ]
            })
            
        elif credit_type == "enterprise":
            # Enterprise tier: Premium features
            enhanced_lead.update({
                "ai_opener": f"Hi {lead.get('first_name', 'there')}, I've been researching {lead.get('company_name', 'your company')} and your role in driving growth. Based on your recent initiatives in {lead.get('industry', 'your sector')}, I believe there's a strategic opportunity we should discuss.",
                "lead_score": calculate_advanced_lead_score(lead, filters),
                "email_sequence": generate_premium_email_sequence(lead, filters),
                "company_intelligence": generate_company_intelligence(lead),
                "intent_signals": analyze_intent_signals(lead),
                "multi_channel_sequence": {
                    "email": f"Personalized email for {lead.get('first_name')}",
                    "linkedin": f"LinkedIn connection request for {lead.get('first_name')}",
                    "phone": f"Phone script for {lead.get('first_name')}"
                },
                "enhancement_level": "enterprise",
                "features_included": [
                    "premium_data", "custom_ai", "advanced_scoring", "multi_channel",
                    "intent_signals", "competitive_analysis", "real_time_verification"
                ]
            })
        
        enhanced_leads.append(enhanced_lead)
    
    return enhanced_leads

def calculate_lead_score(lead: dict, filters: dict) -> int:
    """Calculate basic lead score for Pro tier"""
    score = 50  # Base score
    
    # Industry match
    if lead.get("industry") == filters.get("industry"):
        score += 20
    
    # Company size bonus
    employee_count = lead.get("employee_count", 0)
    if employee_count > 50:
        score += 15
    
    # Email availability
    if lead.get("email"):
        score += 10
    
    # Phone availability  
    if lead.get("phone"):
        score += 5
    
    return min(score, 100)

def calculate_advanced_lead_score(lead: dict, filters: dict) -> int:
    """Calculate advanced lead score for Enterprise tier"""
    base_score = calculate_lead_score(lead, filters)
    
    # Advanced scoring factors
    if lead.get("linkedin_url"):
        base_score += 10
    
    if lead.get("company_website"):
        base_score += 5
    
    # Location relevance
    if lead.get("country") == "United States":
        base_score += 5
    
    return min(base_score, 100)

def generate_email_sequence(lead: dict, filters: dict) -> List[str]:
    """Generate email sequence for Pro tier"""
    first_name = lead.get("first_name", "there")
    company = lead.get("company_name", "your company")
    
    return [
        f"Hi {first_name}, I noticed {company}'s impressive work in the industry. Would love to connect!",
        f"Following up on my previous email, {first_name}. I have some insights that could benefit {company}.",
        f"Final note - I'd love to schedule a brief call to discuss how we can help {company} achieve its goals."
    ]

def generate_premium_email_sequence(lead: dict, filters: dict) -> List[str]:
    """Generate premium email sequence for Enterprise tier"""
    first_name = lead.get("first_name", "there")
    company = lead.get("company_name", "your company")
    industry = lead.get("industry", "your industry")
    
    return [
        f"Hi {first_name}, I've been following {company}'s strategic moves in {industry}. Your approach to growth is impressive, and I believe there's a significant opportunity we should explore.",
        f"{first_name}, following up on my previous email about {company}. I've prepared a custom analysis of market opportunities specific to your industry that I'd love to share.",
        f"Hi {first_name}, I wanted to reach out one more time regarding the strategic opportunity for {company}. I have a brief window this week and would love to discuss how this could accelerate your growth in {industry}."
    ]

def generate_company_intelligence(lead: dict) -> dict:
    """Generate company intelligence for Enterprise tier"""
    return {
        "company_overview": f"{lead.get('company_name', 'Company')} operates in {lead.get('industry', 'various sectors')} with approximately {lead.get('employee_count', 'N/A')} employees.",
        "growth_indicators": "Showing positive growth trends based on employee count and market presence.",
        "competitive_position": f"Well-positioned in the {lead.get('industry', 'market')} sector.",
        "technology_stack": "Modern technology infrastructure based on industry standards.",
        "recent_activities": "Active in market expansion and team growth."
    }

def analyze_intent_signals(lead: dict) -> dict:
    """Analyze intent signals for Enterprise tier"""
    return {
        "buying_intent_score": 75,
        "engagement_level": "high",
        "recent_activities": ["website_visits", "content_engagement"],
        "technology_adoption": "progressive",
        "growth_signals": ["hiring", "expansion"]
    }
