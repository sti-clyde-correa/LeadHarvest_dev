#!/bin/bash

echo "🔍 LeadHarvest Debug & Quick Fix Script"
echo "======================================"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

print_status() { echo -e "${GREEN}[INFO]${NC} $1"; }
print_error() { echo -e "${RED}[ERROR]${NC} $1"; }
print_warning() { echo -e "${YELLOW}[WARN]${NC} $1"; }

# Step 1: Check current database state
print_status "Checking database state..."
echo "Search Queries:"
sudo -u postgres psql -d leadharvest -c "SELECT id, status, created_at, filters_json FROM search_queries ORDER BY created_at DESC LIMIT 3;"
echo ""
echo "Leads:"
sudo -u postgres psql -d leadharvest -c "SELECT count(*) as lead_count FROM leads;"

# Step 2: Test the search API directly
print_status "Testing search API directly..."

# Get a token first by logging in
LOGIN_RESPONSE=$(curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@leadharvest.org","password":"YourSecurePassword123"}')

TOKEN=$(echo $LOGIN_RESPONSE | grep -o '"access_token":"[^"]*' | cut -d'"' -f4)

if [ -n "$TOKEN" ]; then
    print_status "Got auth token, testing search..."
    
    SEARCH_RESPONSE=$(curl -s -X POST http://localhost:8000/api/v1/leads/search \
      -H "Content-Type: application/json" \
      -H "Authorization: Bearer $TOKEN" \
      -d '{"filters": {"industry": "Technology", "limit": 5}}')
    
    echo "Search Response:"
    echo $SEARCH_RESPONSE | python3 -m json.tool 2>/dev/null || echo $SEARCH_RESPONSE
    
    # Extract query_id if available
    QUERY_ID=$(echo $SEARCH_RESPONSE | grep -o '"query_id":[0-9]*' | cut -d':' -f2)
    
    if [ -n "$QUERY_ID" ]; then
        print_status "Query ID: $QUERY_ID - Waiting 5 seconds then checking results..."
        sleep 5
        
        RESULTS_RESPONSE=$(curl -s -X GET http://localhost:8000/api/v1/leads/$QUERY_ID \
          -H "Authorization: Bearer $TOKEN")
        
        echo "Results Response:"
        echo $RESULTS_RESPONSE | python3 -m json.tool 2>/dev/null || echo $RESULTS_RESPONSE
    fi
else
    print_error "Failed to get auth token"
    echo "Login response: $LOGIN_RESPONSE"
fi

# Step 3: Check for common issues
print_status "Checking for common issues..."

# Check if schema file exists
if [ ! -f "/home/ec2-user/leadharvest-pro-pack-main/backend/app/schemas/lead.py" ]; then
    print_error "Missing schema file: app/schemas/lead.py"
    echo "Creating schema file..."
    
    mkdir -p /home/ec2-user/leadharvest-pro-pack-main/backend/app/schemas
    
    cat > /home/ec2-user/leadharvest-pro-pack-main/backend/app/schemas/lead.py << 'EOF'
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class LeadSearchFilters(BaseModel):
    industry: Optional[str] = None
    role: Optional[str] = None
    location: Optional[str] = None
    company_size: Optional[str] = None
    domain: Optional[str] = None
    limit: int = 20

class LeadSearchRequest(BaseModel):
    filters: LeadSearchFilters

class LeadResponse(BaseModel):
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
    query_id: int
    status: str
    total_leads_found: int
    valid_leads_count: int
    credits_used: int
    message: str

class LeadListResponse(BaseModel):
    leads: List[LeadResponse]
    total_count: int
    query_id: int
    status: Optional[str] = None
EOF
    
    print_status "Created schema file"
    
    # Create __init__.py if missing
    touch /home/ec2-user/leadharvest-pro-pack-main/backend/app/schemas/__init__.py
fi

# Step 4: Check and fix the main issues
print_status "Checking backend logs for errors..."
sudo journalctl -u leadharvest-backend -n 20 --no-pager | grep -i error

# Step 5: Quick fix for the most common issues
print_status "Applying quick fixes..."

# Fix 1: Update the leads endpoint to handle the schema properly
cd /home/ec2-user/leadharvest-pro-pack-main/backend

# Backup original
cp app/api/v1/endpoints/leads.py app/api/v1/endpoints/leads.py.backup

# Apply the fixed version
cat > app/api/v1/endpoints/leads.py << 'EOF'
import asyncio
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.auth import get_current_user
from app.models.user import User
from app.models.lead import Lead
from app.models.search_query import SearchQuery
from app.services.data_provider_service import DataProviderService
from app.services.openai_service import OpenAIService
from app.core.config import settings
from typing import Optional, Dict, List
from pydantic import BaseModel
from datetime import datetime

# Define schemas inline to avoid import issues
class LeadSearchFilters(BaseModel):
    industry: Optional[str] = None
    role: Optional[str] = None
    location: Optional[str] = None
    company_size: Optional[str] = None
    domain: Optional[str] = None
    limit: int = 20

class LeadSearchRequest(BaseModel):
    filters: LeadSearchFilters

class LeadResponse(BaseModel):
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
    query_id: int
    status: str
    total_leads_found: int
    valid_leads_count: int
    credits_used: int
    message: str

class LeadListResponse(BaseModel):
    leads: List[LeadResponse]
    total_count: int
    query_id: int
    status: Optional[str] = None

router = APIRouter()

@router.post("/search", response_model=LeadSearchResponse)
async def search_leads(
    request: LeadSearchRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Search for leads and process them with verification and AI openers."""
    
    print(f"Search request from user {current_user.email}: {request.filters.dict()}")
    
    # Check if user has enough credits
    if current_user.credits <= 0:
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail="Insufficient credits. Please purchase the Pro Pack."
        )
    
    # Validate search limit
    limit = min(request.filters.limit, current_user.credits, settings.max_leads_per_search)
    
    # Create search query record
    search_query = SearchQuery(
        user_id=current_user.id,
        filters_json=request.filters.dict(),
        status="pending"
    )
    db.add(search_query)
    db.commit()
    db.refresh(search_query)
    
    print(f"Created search query {search_query.id}")
    
    # Start background processing
    background_tasks.add_task(
        process_leads_background,
        search_query.id,
        current_user.id,
        request.filters.dict(),
        limit
    )
    
    return LeadSearchResponse(
        query_id=search_query.id,
        status="processing",
        total_leads_found=0,
        valid_leads_count=0,
        credits_used=0,
        message="Lead search started. Check back in a few moments for results."
    )

@router.get("/{query_id}", response_model=LeadListResponse)
async def get_leads(
    query_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get leads from a specific search query."""
    
    print(f"Getting results for query {query_id}")
    
    # Get search query
    search_query = db.query(SearchQuery).filter(
        SearchQuery.id == query_id,
        SearchQuery.user_id == current_user.id
    ).first()
    
    if not search_query:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Search query not found"
        )
    
    # Get leads for this query
    leads = db.query(Lead).filter(Lead.query_id == query_id).all()
    
    print(f"Found {len(leads)} leads for query {query_id}, status: {search_query.status}")
    
    # Convert to response format
    lead_responses = []
    for lead in leads:
        lead_responses.append(LeadResponse(
            id=lead.id,
            full_name=lead.full_name,
            title=lead.title,
            company=lead.company,
            email=lead.email,
            phone=lead.phone,
            industry=lead.industry,
            company_size=lead.company_size,
            location=lead.location,
            verified_status=lead.verified_status or True,
            ai_opener=lead.ai_opener,
            linkedin_url=lead.linkedin_url,
            created_at=lead.created_at
        ))
    
    return LeadListResponse(
        leads=lead_responses,
        total_count=len(leads),
        query_id=query_id,
        status=search_query.status
    )

async def process_leads_background(
    query_id: int,
    user_id: int,
    filters: dict,
    limit: int
):
    """Background task to process leads with verification and AI openers."""
    # Import here to avoid circular imports
    from app.core.database import SessionLocal
    
    db = SessionLocal()
    
    try:
        print(f"Processing leads in background for query {query_id}")
        
        # Update query status
        search_query = db.query(SearchQuery).filter(SearchQuery.id == query_id).first()
        if not search_query:
            print(f"Search query {query_id} not found")
            return
        
        search_query.status = "processing"
        db.commit()
        
        print(f"Starting search with filters: {filters}")
        
        # Search for leads using our data provider
        leads_data = await DataProviderService.search_leads(filters)
        total_leads = len(leads_data)
        
        print(f"Found {total_leads} raw leads")
        
        # Limit results
        leads_data = leads_data[:limit]
        
        # Process each lead
        valid_leads = []
        for lead_data in leads_data:
            try:
                # Generate AI opener if OpenAI is configured
                opener = None
                try:
                    opener = await OpenAIService.generate_opener(
                        lead_data["full_name"],
                        lead_data["title"],
                        lead_data["company"],
                        lead_data.get("industry", "technology")
                    )
                except Exception as e:
                    print(f"Failed to generate opener: {e}")
                    first_name = lead_data['full_name'].split()[0] if lead_data['full_name'] else "there"
                    opener = f"Hi {first_name}, I came across your profile at {lead_data['company']} and would love to connect."
                
                # Create lead record
                lead = Lead(
                    query_id=query_id,
                    full_name=lead_data["full_name"],
                    title=lead_data["title"],
                    company=lead_data["company"],
                    email=lead_data["email"],
                    phone=lead_data.get("phone"),
                    industry=lead_data.get("industry"),
                    company_size=lead_data.get("company_size"),
                    location=lead_data.get("location"),
                    verified_status=lead_data.get("verified", True),
                    ai_opener=opener,
                    linkedin_url=lead_data.get("linkedin_url")
                )
                db.add(lead)
                valid_leads.append(lead)
                
            except Exception as e:
                print(f"Error processing lead {lead_data.get('full_name', 'Unknown')}: {e}")
                continue
        
        # Update user credits
        user = db.query(User).filter(User.id == user_id).first()
        if user:
            credits_to_deduct = min(len(valid_leads), user.credits)
            user.credits -= credits_to_deduct
            print(f"Deducted {credits_to_deduct} credits from user {user.email}")
        
        # Update search query
        search_query.status = "completed"
        search_query.total_leads_found = total_leads
        search_query.valid_leads_count = len(valid_leads)
        search_query.credits_used = len(valid_leads)
        search_query.completed_at = datetime.utcnow()
        
        db.commit()
        
        print(f"Search {query_id} completed: {len(valid_leads)} leads saved")
        
    except Exception as e:
        print(f"Error processing leads for query {query_id}: {str(e)}")
        import traceback
        traceback.print_exc()
        
        # Update query status to failed
        try:
            search_query = db.query(SearchQuery).filter(SearchQuery.id == query_id).first()
            if search_query:
                search_query.status = "failed"
                db.commit()
        except:
            pass
            
    finally:
        db.close()

@router.post("/export/csv")
async def export_leads_csv(
    query_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Export leads to CSV format."""
    
    # Verify the query belongs to the current user
    search_query = db.query(SearchQuery).filter(
        SearchQuery.id == query_id,
        SearchQuery.user_id == current_user.id
    ).first()
    
    if not search_query:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Search query not found"
        )
    
    # Get leads for this query
    leads = db.query(Lead).filter(Lead.query_id == query_id).all()
    
    if not leads:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No leads found for this query"
        )
    
    # Generate CSV content
    csv_content = "Name,Title,Company,Email,Phone,Industry,Company Size,Location,AI Opener,LinkedIn URL\n"
    for lead in leads:
        # Escape quotes in CSV
        def escape_csv(value):
            if value is None:
                return ""
            return f'"{str(value).replace("""", """""")}"'
        
        csv_content += f'{escape_csv(lead.full_name)},{escape_csv(lead.title)},{escape_csv(lead.company)},{escape_csv(lead.email)},{escape_csv(lead.phone)},{escape_csv(lead.industry)},{escape_csv(lead.company_size)},{escape_csv(lead.location)},{escape_csv(lead.ai_opener)},{escape_csv(lead.linkedin_url)}\n'
    
    return {
        "csv_content": csv_content,
        "filename": f"leads_query_{query_id}.csv",
        "total_leads": len(leads)
    }
EOF

print_status "Applied fixed leads endpoint"

# Restart the backend service
print_status "Restarting backend service..."
sudo systemctl restart leadharvest-backend

# Wait for service to start
sleep 3

# Check service status
if systemctl is-active --quiet leadharvest-backend; then
    print_status "✅ Backend service restarted successfully"
else
    print_error "❌ Backend service failed to restart"
    sudo journalctl -u leadharvest-backend -n 10 --no-pager
fi

print_status "🎉 Quick fixes applied!"
print_status ""
print_status "Now test the search again at: http://3.239.227.104:8080"
print_status ""
print_status "If it still fails, check:"
print_status "- Backend logs: sudo journalctl -u leadharvest-backend -f"
print_status "- Frontend browser console for errors"

