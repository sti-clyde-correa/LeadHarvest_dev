import httpx
import random
from typing import List, Dict, Optional
from fastapi import HTTPException
from app.core.config import settings
from app.services.apollo_service import ApolloService

class DataProviderService:
    # Keep mock data for development
    MOCK_COMPANIES = [
        "TechCorp", "InnovateLabs", "DataFlow", "CloudScale", "FutureTech",
        "SmartSolutions", "DigitalEdge", "NextGen", "CyberSecure", "AITech"
    ]

    MOCK_NAMES = [
        "John Smith", "Sarah Johnson", "Michael Brown", "Emily Davis", "David Wilson",
        "Lisa Anderson", "Robert Taylor", "Jennifer Martinez", "Christopher Garcia", "Amanda Rodriguez"
    ]

    MOCK_TITLES = [
        "CEO", "CTO", "VP of Engineering", "Head of Product", "Director of Sales",
        "Marketing Manager", "Business Development", "Product Manager", "Engineering Manager", "Sales Director"
    ]

    MOCK_INDUSTRIES = [
        "Technology", "Healthcare", "Finance", "Education", "Manufacturing",
        "Retail", "Real Estate", "Consulting", "Media", "Transportation"
    ]

    MOCK_LOCATIONS = [
        "San Francisco, CA", "New York, NY", "Austin, TX", "Seattle, WA", "Boston, MA",
        "Los Angeles, CA", "Chicago, IL", "Denver, CO", "Atlanta, GA", "Miami, FL"
    ]

    @staticmethod
    async def search_leads(filters: Dict) -> List[Dict]:
        """Search for leads based on filters."""
        
        # Use Apollo if API key is available
        if settings.apollo_api_key and settings.environment == "production":
            try:
                # Extract filters
                company_domains = []
                if filters.get("domain"):
                    company_domains = [filters["domain"]]
                
                titles = []
                if filters.get("role"):
                    titles = [filters["role"]]
                
                locations = []
                if filters.get("location"):
                    locations = [filters["location"]]
                
                industries = []
                if filters.get("industry"):
                    industries = [filters["industry"]]
                
                limit = min(filters.get("limit", 20), 100)
                
                # Call Apollo service
                apollo_service = ApolloService()
                leads = await apollo_service.search_people(
                    company_domains=company_domains if company_domains else None,
                    titles=titles if titles else None,
                    locations=locations if locations else None,
                    industries=industries if industries else None,
                    limit=limit
                )
                
                return leads
                
            except Exception as e:
                print(f"Apollo search failed: {e}")
                # Fall back to mock data
                return DataProviderService._generate_mock_leads(filters)
        
        # Use mock data for development or if no API key
        return DataProviderService._generate_mock_leads(filters)

    @staticmethod
    def _generate_mock_leads(filters: Dict) -> List[Dict]:
        """Generate mock leads for development."""
        limit = min(filters.get("limit", 100), 100)
        leads = []

        for i in range(limit):
            company = random.choice(DataProviderService.MOCK_COMPANIES)
            name = random.choice(DataProviderService.MOCK_NAMES)
            title = random.choice(DataProviderService.MOCK_TITLES)
            industry = filters.get("industry") or random.choice(DataProviderService.MOCK_INDUSTRIES)
            location = filters.get("location") or random.choice(DataProviderService.MOCK_LOCATIONS)

            # Generate email based on name and company
            first_name, last_name = name.split(" ")
            email = f"{first_name.lower()}.{last_name.lower()}@{company.lower()}.com"

            lead = {
                "full_name": name,
                "title": title,
                "company": company,
                "email": email,
                "phone": f"+1-555-{random.randint(100, 999)}-{random.randint(1000, 9999)}",
                "industry": industry,
                "company_size": f"{random.randint(10, 1000)}+ employees",
                "location": location,
                "verified": random.choice([True, False])
            }
            leads.append(lead)

        return leads
