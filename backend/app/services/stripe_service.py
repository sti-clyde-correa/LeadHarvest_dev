from typing import Dict, Any

class StripeService:
    """Mock Stripe service for testing without real API keys"""
    
    @classmethod
    async def create_checkout_session(
        cls,
        credit_type: str,
        credits_amount: int,
        price_cents: int,
        user_email: str,
        success_url: str,
        cancel_url: str
    ) -> Dict[str, Any]:
        """Mock checkout session creation"""
        return {
            "session_id": f"mock_session_{credit_type}_{credits_amount}",
            "session_url": f"https://checkout.stripe.com/mock/{credit_type}"
        }
    
    @classmethod
    async def verify_webhook_signature(cls, body: bytes, signature: str) -> Dict[str, Any]:
        """Mock webhook verification"""
        return {"type": "checkout.session.completed", "data": {"object": {}}}
    
    @classmethod
    async def get_session(cls, session_id: str):
        """Mock session retrieval"""
        return type('MockSession', (), {'payment_status': 'paid'})()
