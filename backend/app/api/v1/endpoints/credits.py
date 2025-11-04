from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.auth import get_current_user
from app.models.user import User

router = APIRouter()

@router.get("/")
async def get_credits(current_user: User = Depends(get_current_user)):
    """Get current user's credit balance for all tiers."""
    return {
        "basic_credits": current_user.basic_credits,
        "pro_credits": current_user.pro_credits,
        "enterprise_credits": current_user.enterprise_credits,
        "total_credits": current_user.basic_credits + current_user.pro_credits + current_user.enterprise_credits,
        "credits": current_user.basic_credits + current_user.pro_credits + current_user.enterprise_credits,  # Legacy compatibility
        "message": "Credits retrieved successfully"
    }
