import asyncio
from dotenv import load_dotenv
load_dotenv()

import sys
sys.path.append('/home/ec2-user/leadharvest-pro-pack-main/backend')

from app.core.database import SessionLocal, engine
from app.models.lead import Lead
from app.models.search_query import SearchQuery
from app.models.user import User
from sqlalchemy.orm import Session

def test_create_leads():
    db = SessionLocal()
    
    try:
        # Get the search query
        query = db.query(SearchQuery).filter(SearchQuery.id == 1).first()
        print(f"Search Query ID: {query.id}, Status: {query.status}")
        
        # Create test leads with correct boolean value
        test_leads = [
            {
                "query_id": 1,
                "full_name": "Test User 1",
                "title": "Software Engineer",
                "company": "TestCorp",
                "email": "test1@testcorp.com",
                "phone": "+1-555-0001",
                "industry": "Technology",
                "company_size": "100-500",
                "location": "San Francisco, CA",
                "verified_status": True,  # Changed to boolean
                "ai_opener": "Test opener 1"
            },
            {
                "query_id": 1,
                "full_name": "Test User 2",
                "title": "CTO",
                "company": "InnovateCo",
                "email": "test2@innovateco.com",
                "phone": "+1-555-0002",
                "industry": "Technology",
                "company_size": "50-100",
                "location": "New York, NY",
                "verified_status": True,  # Changed to boolean
                "ai_opener": "Test opener 2"
            }
        ]
        
        for lead_data in test_leads:
            lead = Lead(**lead_data)
            db.add(lead)
        
        db.commit()
        
        # Check if leads were created
        leads_count = db.query(Lead).filter(Lead.query_id == 1).count()
        print(f"✅ Created {leads_count} leads for query_id=1")
        
        # Get and display the leads
        leads = db.query(Lead).filter(Lead.query_id == 1).all()
        for lead in leads:
            print(f"  - {lead.full_name} ({lead.title} at {lead.company})")
            
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
    finally:
        db.close()

test_create_leads()
