import stripe
from typing import Dict, Any
import os
from app.core.config import settings

# Set Stripe API key
stripe.api_key = settings.stripe_secret_key

class StripeService:
    """Stripe service for credit purchases"""
    
    # Credit tier pricing (in cents)
    CREDIT_PACKAGES = {
        "basic": {
            "credits": 25,
            "price": 5000,  # $50.00
            "name": "Basic Credits Package",
            "description": "25 verified leads with basic AI features"
        },
        "pro": {
            "credits": 100,
            "price": 14900,  # $149.00
            "name": "Pro Credits Package",
            "description": "100 verified leads with advanced AI and company intelligence"
        },
        "enterprise": {
            "credits": 500,
            "price": 50000,  # $500.00
            "name": "Enterprise Credits Package",
            "description": "500 verified leads with premium AI and custom features"
        }
    }
    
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
        """Create a Stripe checkout session for credit purchase."""
        try:
            package_info = cls.CREDIT_PACKAGES.get(credit_type, cls.CREDIT_PACKAGES["pro"])
            
            session = stripe.checkout.Session.create(
                payment_method_types=["card"],
                customer_email=user_email,
                line_items=[
                    {
                        "price_data": {
                            "currency": "usd",
                            "product_data": {
                                "name": package_info["name"],
                                "description": package_info["description"]
                            },
                            "unit_amount": price_cents
                        },
                        "quantity": 1
                    }
                ],
                mode="payment",
                success_url=f"{success_url}?session_id={{CHECKOUT_SESSION_ID}}",
                cancel_url=cancel_url,
                metadata={
                    "credit_type": credit_type,
                    "credits": str(credits_amount),
                    "user_email": user_email
                }
            )
            
            return {
                "session_id": session.id,
                "session_url": session.url
            }
            
        except Exception as e:
            raise Exception(f"Stripe checkout failed: {str(e)}")
    
    @classmethod
    async def verify_webhook_signature(cls, body: bytes, signature: str) -> Dict[str, Any]:
        """Verify Stripe webhook signature and return event."""
        try:
            event = stripe.Webhook.construct_event(
                body, signature, settings.stripe_webhook_secret
            )
            return event
        except Exception as e:
            raise Exception(f"Webhook verification failed: {str(e)}")
    
    @classmethod
    async def get_session(cls, session_id: str):
        """Retrieve a Stripe checkout session."""
        try:
            session = stripe.checkout.Session.retrieve(session_id)
            return session
        except Exception as e:
            raise Exception(f"Failed to retrieve session: {str(e)}")
