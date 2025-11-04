from fastapi import APIRouter
from app.api.v1.endpoints import auth, credits

api_router = APIRouter()
# Include only working endpoints for now
api_router.include_router(auth.router, prefix="/auth", tags=["authentication"])
api_router.include_router(credits.router, prefix="/credits", tags=["credits"])
