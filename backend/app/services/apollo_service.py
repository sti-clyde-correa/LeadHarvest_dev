import aiohttp
import asyncio
from typing import Dict, List, Optional
import os
from app.core.config import settings

class ApolloService:
    """Apollo.io API integration for real lead data"""
    
    def __init__(self):
        self.api_key = settings.apollo_api_key
        self.base_url = settings.apollo_base_url or "https://api.apollo.io/v1"
        self.session = None
    
    async def get_session(self):
        """Get or create aiohttp session"""
        if not self.session:
            self.session = aiohttp.ClientSession()
        return self.session
    
    async def close_session(self):
        """Close aiohttp session"""
        if self.session:
            await self.session.close()
            self.session = None
    
    async def search_people(
        self,
        industry: Optional[str] = None,
        job_titles: Optional[List[str]] = None,
        company_size: Optional[str] = None,
        location: Optional[str] = None,
        limit: int = 50
    ) -> List[Dict]:
        """Search for people using Apollo API"""
        
        session = await self.get_session()
        
        # Build Apollo API request payload
        payload = {
            "page": 1,
            "per_page": min(limit, 200)  # Apollo max is 200
        }
        
        # Map filters to Apollo format
        if industry:
            payload["person_industries"] = [industry]
        
        if job_titles:
            payload["person_titles"] = job_titles
        
        if company_size:
            # Map our size ranges to Apollo format
            size_mapping = {
                "1-10": "1,10",
                "11-50": "11,50", 
                "51-200": "51,200",
                "201-1000": "201,1000",
                "1000+": "1001,10000"
            }
            if company_size in size_mapping:
                payload["organization_num_employees_ranges"] = [size_mapping[company_size]]
        
        if location:
            payload["person_locations"] = [location]
        
        # Headers with API key
        headers = {
            "Content-Type": "application/json",
            "X-Api-Key": self.api_key
        }
        
        try:
            async with session.post(
                f"{self.base_url}/mixed_people/search",
                json=payload,
                headers=headers,
                timeout=30
            ) as response:
                
                if response.status == 200:
                    data = await response.json()
                    await self.close_session()  # Close session after successful request
                    return self.process_apollo_response(data)
                else:
                    error_text = await response.text()
                    await self.close_session()
                    raise Exception(f"Apollo API error {response.status}: {error_text}")
                    
        except asyncio.TimeoutError:
            await self.close_session()
            raise Exception("Apollo API timeout")
        except Exception as e:
            await self.close_session()
            raise Exception(f"Apollo API request failed: {str(e)}")
    
    def process_apollo_response(self, data: Dict) -> List[Dict]:
        """Process Apollo API response into our lead format"""
        
        leads = []
        people = data.get("people", [])
        
        for person in people:
            try:
                # Extract person data
                first_name = person.get("first_name", "")
                last_name = person.get("last_name", "")
                email = person.get("email", "")
                title = person.get("title", "")
                
                # Extract organization data
                organization = person.get("organization", {}) or {}
                company_name = organization.get("name", "")
                industry = organization.get("industry", "")
                
                # Skip leads without email or company
                if not email or not company_name:
                    continue
                
                lead_data = {
                    "first_name": first_name,
                    "last_name": last_name,
                    "email": email,
                    "title": title,
                    "company_name": company_name,
                    "industry": industry,
                    "phone": person.get("phone_numbers", [{}])[0].get("raw_number", "") if person.get("phone_numbers") else "",
                    "linkedin_url": person.get("linkedin_url", ""),
                    "city": person.get("city", ""),
                    "state": person.get("state", ""),
                    "country": person.get("country", ""),
                    "employee_count": organization.get("estimated_num_employees", 0),
                    "company_website": organization.get("website_url", ""),
                    "location": f"{person.get('city', '')}, {person.get('state', '')}".strip(", "),
                    "apollo_id": person.get("id", "")
                }
                
                leads.append(lead_data)
                
            except Exception as e:
                # Skip malformed lead data
                print(f"Error processing lead: {e}")
                continue
        
        return leads

# Global instance
apollo_service = ApolloService()

async def search_leads_apollo(filters: Dict, limit: int = 50) -> List[Dict]:
    """Convenience function to search leads"""
    return await apollo_service.search_people(
        industry=filters.get("industry"),
        job_titles=[filters.get("role")] if filters.get("role") else None,
        company_size=filters.get("company_size"),
        location=filters.get("location"),
        limit=limit
    )
