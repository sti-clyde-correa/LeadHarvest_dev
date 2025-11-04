from fastapi import APIRouter
from app.api.v1.endpoints import auth, credits, leads, checkout

api_router = APIRouter()
# Include working endpoints
api_router.include_router(auth.router, prefix="/auth", tags=["authentication"])
api_router.include_router(credits.router, prefix="/credits", tags=["credits"])
api_router.include_router(leads.router, prefix="/leads", tags=["leads"])
api_router.include_router(checkout.router, prefix="/checkout", tags=["checkout"])
