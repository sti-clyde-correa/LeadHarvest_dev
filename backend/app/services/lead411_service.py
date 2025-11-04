import aiohttp
from typing import Dict, List, Optional
from app.core.config import settings

class Lead411Service:
    def __init__(self):
        self.email = settings.lead411_email  # sales@leadharvest.org
        self.password = settings.lead411_password  # Your password
        self.base_url = "https://api.lead411.com/v1"
        self.token = None
        self.session = None
    
    async def get_session(self):
        if not self.session:
            self.session = aiohttp.ClientSession()
        return self.session
    
    async def authenticate(self):
        """Login and get JWT token"""
        session = await self.get_session()
    
        url = f"{self.base_url}/authenticate_user"
        params = {
            "email": self.email,
            "password": self.password
        }
    
        print(f"🔗 Calling: {url}")
        print(f"📧 Email: {self.email}")
        print(f"🔑 Password: {self.password}")
    
        async with session.post(url, params=params) as response:
            response_text = await response.text()
            print(f"📥 Status: {response.status}")
            print(f"📥 Response: {response_text}")
        
            if response.status == 200:
                data = await response.json()
                self.token = data.get("token")
                return self.token
            else:
                raise Exception(f"Lead411 auth failed: {response.status} - {response_text}")

    
    async def search_people(
        self,
        industry: Optional[str] = None,
        job_titles: Optional[List[str]] = None,
        company_size: Optional[str] = None,
        location: Optional[str] = None,
        limit: int = 50
    ) -> List[Dict]:
        """Search using Lead411 API"""
        
        # Get token if not already authenticated
        if not self.token:
            await self.authenticate()
        
        session = await self.get_session()
        
        # Build search params
        params = {
            "token": self.token,
            "email_filter": "peopleResultsEmails",  # Only show contacts with emails
            "limit": min(limit, 100),  # Max 100 per page
            "page": 1
        }
        
        # Map filters to Lead411 format
        if job_titles:
            params["title_keyword"] = ",".join(job_titles)
        
        if location:
            # Lead411 uses state codes - you may need to map city to state
            params["State_array"] = location
        
        # Note: Lead411 has different params for industry/company size
        # Check their docs for exact mapping
        
        url = f"{self.base_url}/search/searchUsingJSON"
        
        async with session.post(url, params=params) as response:
            if response.status == 200:
                data = await response.json()
                return self.process_lead411_response(data)
            else:
                raise Exception(f"Lead411 search failed: {response.status}")

    async def get_quota(self):
        """Check remaining credits"""
        if not self.token:
            await self.authenticate()
    
        session = await self.get_session()
        url = f"{self.base_url}/get_customer_quota"
        params = {"token": self.token}
    
        async with session.post(url, params=params) as response:
            if response.status == 200:
                data = await response.json()
                return data
            else:
                raise Exception(f"Quota check failed: {response.status}")

    async def close_session(self):
        """Close aiohttp session"""
        if self.session:
            await self.session.close()
            self.session = None


    
    def process_lead411_response(self, data: Dict) -> List[Dict]:
        """Convert Lead411 format to your lead format"""
        # Process based on their response structure
        # You'll need to map their field names to yours
        leads = []
        # ... mapping code
        return leads

