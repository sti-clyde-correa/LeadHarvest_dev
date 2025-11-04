from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.auth import get_current_user
from app.models.user import User, CreditPurchase, CreditType
from app.schemas.user import (
    CheckoutSessionRequest, 
    CheckoutSessionResponse, 
    PaymentSuccessResponse,
    CreditBalance,
    CREDIT_TIER_CONFIGS
)
from app.services.stripe_service import StripeService
from app.core.config import settings

router = APIRouter()

@router.post("/session", response_model=CheckoutSessionResponse)
async def create_checkout_session(
    request: CheckoutSessionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a Stripe checkout session for the specified credit tier."""
    try:
        # Get tier configuration
        tier_config = CREDIT_TIER_CONFIGS.get(request.credit_type)
        if not tier_config:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid credit type: {request.credit_type}"
            )
        
        # Get package details (assuming single package per tier for now)
        package = tier_config.package_sizes[0]
        credits_amount = package["credits"]
        price_cents = package["price"]
        
        # Create Stripe session
        session_data = await StripeService.create_checkout_session(
            credit_type=request.credit_type,
            credits_amount=credits_amount,
            price_cents=price_cents,
            user_email=current_user.email,
            success_url=request.success_url,
            cancel_url=request.cancel_url
        )
        
        # Create pending purchase record
        purchase = CreditPurchase(
            user_id=current_user.id,
            credit_type=request.credit_type,
            credits_purchased=credits_amount,
            amount_paid=price_cents,
            stripe_session_id=session_data["session_id"],
            status="pending"
        )
        
        db.add(purchase)
        db.commit()

        return CheckoutSessionResponse(
            session_id=session_data["session_id"],
            session_url=session_data["session_url"],
            credit_type=request.credit_type,
            credits_amount=credits_amount,
            price=price_cents
        )
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create checkout session: {str(e)}"
        )

@router.post("/webhook")
async def stripe_webhook(request: Request, db: Session = Depends(get_db)):
    """Handle Stripe webhook events for credit purchases."""
    try:
        # Get the raw body
        body = await request.body()
        signature = request.headers.get("stripe-signature")

        if not signature:
            raise HTTPException(status_code=400, detail="Missing stripe-signature header")

        # Verify webhook signature
        event = await StripeService.verify_webhook_signature(body, signature)

        # Handle the event
        if event["type"] == "checkout.session.completed":
            session = event["data"]["object"]
            session_id = session["id"]
            
            # Find the purchase record
            purchase = db.query(CreditPurchase)\
                .filter(CreditPurchase.stripe_session_id == session_id)\
                .first()
                
            if not purchase:
                # If no purchase record, try to create from session metadata
                customer_email = session.get("customer_details", {}).get("email")
                credit_type_str = session.get("metadata", {}).get("credit_type", "pro")
                credits_purchased = int(session.get("metadata", {}).get("credits", 100))
                amount_paid = int(session.get("amount_total", 0))
                
                # Find user
                user = db.query(User).filter(User.email == customer_email).first()
                if not user:
                    raise HTTPException(status_code=400, detail="User not found")
                
                # Create purchase record
                purchase = CreditPurchase(
                    user_id=user.id,
                    credit_type=CreditType(credit_type_str),
                    credits_purchased=credits_purchased,
                    amount_paid=amount_paid,
                    stripe_session_id=session_id,
                    stripe_payment_intent_id=session.get("payment_intent"),
                    status="completed"
                )
                db.add(purchase)
            else:
                # Update existing purchase record
                purchase.status = "completed"
                purchase.stripe_payment_intent_id = session.get("payment_intent")
            
            # Add credits to user
            user = db.query(User).filter(User.id == purchase.user_id).first()
            if user:
                user.add_credits(purchase.credit_type, purchase.credits_purchased)
            
            db.commit()

            return {"status": "success", "message": "Payment processed successfully"}

        elif event["type"] == "checkout.session.expired":
            session = event["data"]["object"]
            session_id = session["id"]
            
            # Mark purchase as failed
            purchase = db.query(CreditPurchase)\
                .filter(CreditPurchase.stripe_session_id == session_id)\
                .first()
            if purchase:
                purchase.status = "failed"
                db.commit()

        return {"status": "success", "message": "Webhook received"}

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Webhook error: {str(e)}"
        )

@router.get("/success/{session_id}", response_model=PaymentSuccessResponse)
async def payment_success(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Handle successful payment confirmation and return updated balance."""
    try:
        # Find purchase record
        purchase = db.query(CreditPurchase)\
            .filter(
                CreditPurchase.stripe_session_id == session_id,
                CreditPurchase.user_id == current_user.id
            )\
            .first()
        
        if not purchase:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Purchase record not found"
            )
        
        if purchase.status != "completed":
            # Verify with Stripe
            session = await StripeService.get_session(session_id)
            if not session or session.payment_status != "paid":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Payment not confirmed"
                )
            
            # Update purchase and add credits
            purchase.status = "completed"
            current_user.add_credits(purchase.credit_type, purchase.credits_purchased)
            db.commit()
            db.refresh(current_user)

        return PaymentSuccessResponse(
            user_id=current_user.id,
            credits_added=purchase.credits_purchased,
            credit_type=purchase.credit_type,
            new_balance=CreditBalance(
                basic_credits=current_user.basic_credits,
                pro_credits=current_user.pro_credits,
                enterprise_credits=current_user.enterprise_credits,
                total_credits=current_user.credits
            )
        )

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Payment confirmation failed: {str(e)}"
        )

@router.get("/verify/{session_id}")
async def verify_purchase(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Verify a purchase and ensure credits are properly added."""
    try:
        # Get purchase record
        purchase = db.query(CreditPurchase)\
            .filter(
                CreditPurchase.stripe_session_id == session_id,
                CreditPurchase.user_id == current_user.id
            )\
            .first()
        
        if not purchase:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Purchase not found"
            )
        
        # Get Stripe session details
        stripe_session = await StripeService.get_session(session_id)
        
        return {
            "purchase_status": purchase.status,
            "credits_purchased": purchase.credits_purchased,
            "credit_type": purchase.credit_type,
            "stripe_payment_status": stripe_session.payment_status if stripe_session else "unknown",
            "current_balance": {
                "basic_credits": current_user.basic_credits,
                "pro_credits": current_user.pro_credits,
                "enterprise_credits": current_user.enterprise_credits,
                "total_credits": current_user.credits
            }
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Verification failed: {str(e)}"
        )

@router.post("/manual-credit/{user_id}")
async def add_manual_credits(
    user_id: int,
    credit_type: CreditType,
    credits: int,
    admin_user: User = Depends(get_current_user),  # Add admin check later
    db: Session = Depends(get_db)
):
    """Manually add credits to a user (admin only)."""
    # TODO: Add admin permission check
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Add credits
    user.add_credits(credit_type, credits)
    
    # Create purchase record for tracking
    purchase = CreditPurchase(
        user_id=user_id,
        credit_type=credit_type,
        credits_purchased=credits,
        amount_paid=0,  # Manual addition
        stripe_session_id=f"manual_{user_id}_{int(datetime.utcnow().timestamp())}",
        status="completed"
    )
    
    db.add(purchase)
    db.commit()
    
    return {
        "message": f"Added {credits} {credit_type.value} credits to user {user_id}",
        "new_balance": {
            "basic_credits": user.basic_credits,
            "pro_credits": user.pro_credits,
            "enterprise_credits": user.enterprise_credits,
            "total_credits": user.credits
        }
    }

