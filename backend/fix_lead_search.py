import asyncio
from dotenv import load_dotenv
load_dotenv()

import sys
sys.path.append('/home/ec2-user/leadharvest-pro-pack-main/backend')

from app.core.database import SessionLocal
from app.models.lead import Lead
from app.models.search_query import SearchQuery
from app.services.data_provider_service import DataProviderService
from app.services.openai_service import OpenAIService
from app.services.email_verification_service import EmailVerificationService

async def fix_search_query():
    db = SessionLocal()
    
    try:
        # Get search query 1
        query = db.query(SearchQuery).filter(SearchQuery.id == 1).first()
        if not query:
            print("No search query found")
            return
            
        print(f"Processing search query {query.id}")
        
        # Get leads from data provider
        filters = {
            "industry": "Technology",
            "role": "Software Engineer", 
            "location": "United States",
            "limit": 5
        }
        
        leads_data = await DataProviderService.search_leads(filters)
        print(f"Found {len(leads_data)} leads from data provider")
        
        # Process each lead
        for lead_data in leads_data:
            # Verify email
            is_verified = await EmailVerificationService.verify_email(lead_data.get('email', ''))
            
            # Generate AI opener
            opener = await OpenAIService.generate_opener(
                lead_name=lead_data.get('full_name', 'Unknown'),
                job_title=lead_data.get('title', 'Unknown'),
                company_name=lead_data.get('company', 'Unknown'),
                industry=lead_data.get('industry', 'Technology')
            )
            
            # Create lead record
            lead = Lead(
                query_id=query.id,
                full_name=lead_data.get('full_name', 'Unknown'),
                title=lead_data.get('title', 'Unknown'),
                company=lead_data.get('company', 'Unknown'),
                email=lead_data.get('email', ''),
                phone=lead_data.get('phone', ''),
                industry=lead_data.get('industry', ''),
                company_size=str(lead_data.get('company_size', '')),
                location=lead_data.get('location', ''),
                verified_status=bool(is_verified),  # Ensure boolean
                ai_opener=opener
            )
            db.add(lead)
            print(f"  Added: {lead.full_name} - {lead.title} at {lead.company}")
        
        # Update search query
        query.status = 'completed'
        query.total_leads_found = len(leads_data)
        query.valid_leads_count = len(leads_data)
        query.credits_used = len(leads_data)
        
        db.commit()
        print(f"✅ Successfully processed {len(leads_data)} leads")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
    finally:
        db.close()

asyncio.run(fix_search_query())
