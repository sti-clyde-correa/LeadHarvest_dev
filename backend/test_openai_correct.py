import asyncio
from dotenv import load_dotenv
load_dotenv()

import sys
sys.path.append('/home/ec2-user/leadharvest-pro-pack-main/backend')

from app.services.openai_service import OpenAIService
from app.core.config import settings

async def test_openai():
    print(f"OpenAI API Key configured: {bool(settings.openai_api_key)}")
    
    if not settings.openai_api_key:
        print("❌ OpenAI API key not found in .env!")
        return
    
    # Use the correct parameter names
    print("\n🤖 Testing OpenAI opener generation...")
    try:
        opener = await OpenAIService.generate_opener(
            lead_name="John Smith",  # Changed from full_name
            job_title="CTO",
            company_name="TechCorp",
            industry="Technology"
        )
        print(f"✅ Generated opener:\n{opener}")
    except Exception as e:
        print(f"❌ Error: {e}")

asyncio.run(test_openai())
