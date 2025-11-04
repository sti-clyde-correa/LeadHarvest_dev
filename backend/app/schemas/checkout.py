from pydantic import BaseModel
from typing import Optional

class CheckoutSessionRequest(BaseModel):
    tier: str = "pro"  # Default to pro tier
    success_url: str = "http://localhost:3000/success"
    cancel_url: str = "http://localhost:3000/cancel"

class CheckoutSessionResponse(BaseModel):
    session_id: str
    session_url: str
    message: str = "Checkout session created successfully"

class StripeWebhookRequest(BaseModel):
    type: str
    data: dict

class PaymentSuccessResponse(BaseModel):
    user_id: int
    credits_added: int
    tier: str
