import asyncio
from app.services.lead411_service import Lead411Service
from app.core.config import settings

async def test_auth():
    # Check if credentials are loaded
    print(f"📧 Email from config: {settings.lead411_email}")
    print(f"🔑 Password loaded: {'Yes' if settings.lead411_password else 'No'}")
    print(f"🔑 Password length: {len(settings.lead411_password) if settings.lead411_password else 0}")
    print()
    
    service = Lead411Service()
    try:
        token = await service.authenticate()
        print(f"✅ Authentication successful!")
        print(f"Token: {token[:50]}...")
        
        quota = await service.get_quota()
        print(f"📊 Credits remaining: {quota}")
        
    except Exception as e:
        print(f"❌ Error: {e}")
    finally:
        await service.close_session()

if __name__ == "__main__":
    asyncio.run(test_auth())


