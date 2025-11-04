from pydantic import BaseModel, EmailStr
from typing import Optional, Dict, Any, List
from datetime import datetime

class LeadSearchFilters(BaseModel):
    """Search filters for lead search"""
    industry: Optional[str] = None
    role: Optional[str] = None
    location: Optional[str] = None
    company_size: Optional[str] = None
    domain: Optional[str] = None
    limit: int = 20

class LeadSearchRequest(BaseModel):
    """Request model for lead search"""
    filters: LeadSearchFilters

class LeadResponse(BaseModel):
    """Response model for a single lead"""
    id: int
    full_name: str
    title: str
    company: str
    email: str
    phone: Optional[str] = None
    industry: Optional[str] = None
    company_size: Optional[str] = None
    location: Optional[str] = None
    verified_status: bool
    ai_opener: Optional[str] = None
    linkedin_url: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class LeadSearchResponse(BaseModel):
    """Response model for lead search initiation"""
    query_id: int
    status: str
    total_leads_found: int
    valid_leads_count: int
    credits_used: int
    message: str

class LeadListResponse(BaseModel):
    """Response model for lead list"""
    leads: List[LeadResponse]
    total_count: int
    query_id: int
    status: Optional[str] = None
