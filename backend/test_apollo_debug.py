import asyncio
import httpx
import json
from dotenv import load_dotenv
import os

# Load environment variables
load_dotenv()

async def test_apollo_raw():
    api_key = os.getenv("APOLLO_API_KEY")
    base_url = os.getenv("APOLLO_BASE_URL", "https://api.apollo.io/v1")
    
    print(f"API Key: {api_key[:10]}..." if api_key else "No API key")
    print(f"Base URL: {base_url}")
    
    if not api_key:
        print("❌ No Apollo API key found!")
        return
    
    # Test 1: Simple API connection test
    print("\n📡 Testing Apollo API connection...")
    
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            # First, let's test a simple endpoint
            response = await client.post(
                f"{base_url}/auth/health",
                headers={
                    "Content-Type": "application/json",
                    "Cache-Control": "no-cache"
                },
                json={"api_key": api_key}
            )
            print(f"Health check status: {response.status_code}")
            print(f"Response: {response.text[:200]}")
    except Exception as e:
        print(f"Health check error: {e}")
    
    # Test 2: Try the people search endpoint
    print("\n🔍 Testing people search endpoint...")
    
    search_params = {
        "api_key": api_key,
        "per_page": 2,
        "page": 1,
        "person_titles": ["Software Engineer"]
    }
    
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            response = await client.post(
                f"{base_url}/mixed_people/search",
                json=search_params,
                headers={
                    "Content-Type": "application/json",
                    "Cache-Control": "no-cache"
                }
            )
            
            print(f"Search status code: {response.status_code}")
            
            if response.status_code == 200:
                data = response.json()
                print(f"Success! Found {len(data.get('people', []))} people")
                print(f"Response keys: {data.keys()}")
                
                if data.get('people'):
                    person = data['people'][0]
                    print(f"\nFirst result:")
                    print(f"  Name: {person.get('name')}")
                    print(f"  Title: {person.get('title')}")
                    print(f"  Company: {person.get('organization', {}).get('name')}")
            else:
                print(f"Error response: {response.text[:500]}")
                
    except Exception as e:
        print(f"Search error: {type(e).__name__}: {e}")

if __name__ == "__main__":
    asyncio.run(test_apollo_raw())
