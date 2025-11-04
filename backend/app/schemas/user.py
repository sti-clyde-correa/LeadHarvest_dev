from pydantic import BaseModel, EmailStr
from typing import Optional, Dict, List
from datetime import datetime
from enum import Enum

class CreditType(str, Enum):
    BASIC = "basic"
    PRO = "pro"
    ENTERPRISE = "enterprise"

class UserBase(BaseModel):
    email: EmailStr

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class CreditBalance(BaseModel):
    basic_credits: int
    pro_credits: int
    enterprise_credits: int
    total_credits: int

class UserResponse(UserBase):
    id: int
    basic_credits: int
    pro_credits: int
    enterprise_credits: int
    is_active: bool
    created_at: datetime
    
    @property
    def credits(self) -> int:
        """Legacy property for backward compatibility."""
        return self.basic_credits + self.pro_credits + self.enterprise_credits

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

class TokenData(BaseModel):
    email: Optional[str] = None

# Enhanced credit responses
class CreditsResponse(BaseModel):
    basic_credits: int
    pro_credits: int
    enterprise_credits: int
    total_credits: int
    message: str = "Credits retrieved successfully"

# Credit purchase schemas
class CheckoutSessionRequest(BaseModel):
    credit_type: CreditType
    success_url: str = "http://3.239.227.104:3000/success"
    cancel_url: str = "http://3.239.227.104:3000/cancel"

class CheckoutSessionResponse(BaseModel):
    session_id: str
    session_url: str
    credit_type: CreditType
    credits_amount: int
    price: int  # in cents
    message: str = "Checkout session created successfully"

class CreditPurchaseRequest(BaseModel):
    credit_type: CreditType
    stripe_session_id: str

class CreditPurchaseResponse(BaseModel):
    id: int
    user_id: int
    credit_type: CreditType
    credits_purchased: int
    amount_paid: int
    status: str
    created_at: datetime

class PaymentSuccessResponse(BaseModel):
    user_id: int
    credits_added: int
    credit_type: CreditType
    new_balance: CreditBalance

# Credit usage schemas
class CreditUsageRequest(BaseModel):
    credit_type: CreditType
    credits_to_use: int
    operation: str = "lead_search"
    leads_found: int = 0

class CreditUsageResponse(BaseModel):
    credits_used: int
    credit_type: CreditType
    remaining_balance: int
    operation: str

# Lead search with credit type
class LeadSearchRequest(BaseModel):
    filters: Dict
    credit_type: CreditType = CreditType.PRO
    max_results: int = 50

class LeadSearchResponse(BaseModel):
    query_id: int
    status: str
    credits_used: int
    credit_type: CreditType
    estimated_leads: int
    message: str

# Credit tier configuration
class CreditTierConfig(BaseModel):
    credit_type: CreditType
    price_per_credit: float
    package_sizes: List[Dict[str, int]]  # [{"credits": 25, "price": 5000}, ...]
    features: List[str]
    ai_enhancement_level: str

# Purchase history
class PurchaseHistory(BaseModel):
    id: int
    credit_type: CreditType
    credits_purchased: int
    amount_paid: int
    status: str
    created_at: datetime

class UsageHistory(BaseModel):
    id: int
    credit_type: CreditType
    credits_used: int
    leads_found: int
    operation: str
    created_at: datetime

class UserDashboard(BaseModel):
    user: UserResponse
    credit_balance: CreditBalance
    recent_purchases: List[PurchaseHistory]
    recent_usage: List[UsageHistory]
    total_leads_generated: int
    
# Credit tier pricing configuration
CREDIT_TIER_CONFIGS = {
    CreditType.BASIC: CreditTierConfig(
        credit_type=CreditType.BASIC,
        price_per_credit=2.00,
        package_sizes=[
            {"credits": 25, "price": 5000}  # $50 for 25 credits
        ],
        features=[
            "Verified contact data (name, email, phone, title)",
            "Basic AI-generated email openers",
            "Email verification included",
            "CSV export functionality",
            "Basic company information"
        ],
        ai_enhancement_level="basic"
    ),
    CreditType.PRO: CreditTierConfig(
        credit_type=CreditType.PRO,
        price_per_credit=1.49,
        package_sizes=[
            {"credits": 100, "price": 14900}  # $149 for 100 credits
        ],
        features=[
            "Enhanced contact data + social profiles",
            "Advanced AI-generated email sequences (3-5 emails)",
            "Company intelligence reports (funding, tech stack)",
            "AI lead scoring with quality reasoning",
            "LinkedIn profile analysis",
            "Advanced email verification",
            "Priority processing speed",
            "HubSpot & Salesforce integration ready"
        ],
        ai_enhancement_level="advanced"
    ),
    CreditType.ENTERPRISE: CreditTierConfig(
        credit_type=CreditType.ENTERPRISE,
        price_per_credit=1.00,
        package_sizes=[
            {"credits": 500, "price": 50000}  # $500 for 500 credits
        ],
        features=[
            "Premium data enrichment + intent signals",
            "Custom AI training for your industry",
            "Multi-channel sequences (email + LinkedIn + phone)",
            "Advanced lead scoring + buying intent analysis",
            "Company competitive analysis",
            "Real-time data verification",
            "White-label reporting capabilities",
            "All CRM integrations + API access",
            "Dedicated account manager",
            "Custom data fields and workflows"
        ],
        ai_enhancement_level="premium"
    )
}

