import asyncio
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Add parent directory to path
import sys
sys.path.append('/home/ec2-user/leadharvest-pro-pack-main/backend')

from app.services.apollo_service import ApolloService
from app.core.config import settings

async def test_apollo():
    print(f"Apollo API Key configured: {bool(settings.apollo_api_key)}")
    print(f"Environment: {settings.environment}")
    
    if not settings.apollo_api_key:
        print("❌ Apollo API key not found in .env!")
        return
    
    print("\n🔍 Testing Apollo.io people search...")
    
    try:
        # Search for software engineers in tech companies
        results = await ApolloService.search_people(
            titles=["Software Engineer", "CTO", "VP Engineering"],
            locations=["United States"],
            limit=5
        )
        
        print(f"\n✅ Found {len(results)} leads:")
        for i, lead in enumerate(results, 1):
            print(f"\n{i}. {lead['full_name']}")
            print(f"   Title: {lead['title']}")
            print(f"   Company: {lead['company']}")
            print(f"   Email: {lead['email']}")
            print(f"   Verified: {lead.get('verified', False)}")
            
    except Exception as e:
        print(f"❌ Error: {e}")

if __name__ == "__main__":
    asyncio.run(test_apollo())
