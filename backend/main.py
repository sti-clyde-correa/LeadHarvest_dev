from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer
from contextlib import asynccontextmanager
import uvicorn

from app.core.config import settings
from app.core.database import engine, Base
from app.api.v1.api import api_router
from app.core.auth import get_current_user

# Create database tables
Base.metadata.create_all(bind=engine)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("🚀 Starting LeadHarvest API...")
    yield
    # Shutdown
    print("🛑 Shutting down LeadHarvest API...")

app = FastAPI(
    title="LeadHarvest API",
    description="API for LeadHarvest Pro Pack MVP - Verified leads with AI openers",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware - Allow all origins in production for now
# You can restrict this later to your specific domain
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins - change to specific domains in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routes
app.include_router(api_router, prefix="/api/v1")

# Health check endpoint
@app.get("/")
async def root():
    return {
        "message": "Welcome to LeadHarvest API",
        "version": "1.0.0",
        "docs": "/docs"
    }

# Protected endpoint example
@app.get("/protected")
async def protected_route(current_user: dict = Depends(get_current_user)):
    return {"message": f"Hello {current_user['email']}!"}

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True if settings.debug else False
    )
