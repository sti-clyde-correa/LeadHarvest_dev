import asyncio
from dotenv import load_dotenv
load_dotenv()

import sys
sys.path.append('/home/ec2-user/leadharvest-pro-pack-main/backend')

from app.services.data_provider_service import DataProviderService
from app.services.apollo_service import ApolloService
from app.core.config import settings

async def test_lead_search():
    print(f"Environment: {settings.environment}")
    print(f"Apollo API Key configured: {bool(settings.apollo_api_key)}")
    
    filters = {
        "industry": "Technology",
        "role": "Software Engineer",
        "location": "United States",
        "limit": 5
    }
    
    print(f"\n🔍 Testing lead search with filters: {filters}")
    
    try:
        # Call the data provider service
        leads = await DataProviderService.search_leads(filters)
        
        print(f"✅ Found {len(leads)} leads:")
        for i, lead in enumerate(leads[:3], 1):
            print(f"\n{i}. {lead.get('full_name', 'Unknown')}")
            print(f"   Title: {lead.get('title', 'Unknown')}")
            print(f"   Company: {lead.get('company', 'Unknown')}")
            print(f"   Email: {lead.get('email', 'Unknown')}")
            
    except Exception as e:
        print(f"❌ Error during lead search: {type(e).__name__}: {e}")
        import traceback
        traceback.print_exc()

asyncio.run(test_lead_search())
