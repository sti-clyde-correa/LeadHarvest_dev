import openai
from typing import List, Dict, Optional
from app.core.config import settings
import asyncio

# Set OpenAI API key
openai.api_key = settings.openai_api_key

class OpenAIService:
    """OpenAI service for AI-powered lead enhancement"""
    
    @staticmethod
    async def generate_basic_opener(name: str, company: str, title: str, industry: str) -> str:
        """Generate basic AI opener for Basic tier"""
        try:
            response = await openai.ChatCompletion.acreate(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are a professional sales assistant. Create brief, friendly email openers."},
                    {"role": "user", "content": f"Write a brief professional email opener for {name}, {title} at {company} in {industry}. Keep it under 2 sentences."}
                ],
                max_tokens=100,
                temperature=0.7
            )
            return response.choices[0].message.content.strip()
        except Exception as e:
            return f"Hi {name}, I'd love to connect with you at {company}!"
    
    @staticmethod
    async def generate_pro_email_sequence(name: str, company: str, title: str, industry: str) -> List[str]:
        """Generate 3-email sequence for Pro tier"""
        try:
            response = await openai.ChatCompletion.acreate(
                model="gpt-4",
                messages=[
                    {"role": "system", "content": "You are an expert B2B sales copywriter. Create personalized email sequences."},
                    {"role": "user", "content": f"""Create a 3-email sequence for {name}, {title} at {company} in {industry}.
                    
                    Email 1: Introduction with value proposition
                    Email 2: Follow-up with specific benefit
                    Email 3: Final touchpoint with clear CTA
                    
                    Keep each email under 150 words. Return as JSON array."""}
                ],
                max_tokens=800,
                temperature=0.7
            )
            
            import json
            return json.loads(response.choices[0].message.content)
        except Exception as e:
            return [
                f"Hi {name}, I noticed {company}'s growth in {industry}...",
                f"Following up on my previous email about helping {company}...",
                f"Final note - would love to chat about {company}'s goals."
            ]
    
    @staticmethod
    async def calculate_lead_score(lead_data: Dict, search_criteria: Dict) -> Dict:
        """Calculate lead score with AI reasoning for Pro tier"""
        try:
            response = await openai.ChatCompletion.acreate(
                model="gpt-4",
                messages=[
                    {"role": "system", "content": "You are a lead scoring expert. Analyze leads and provide scores with reasoning."},
                    {"role": "user", "content": f"""Analyze this lead and provide a score (1-100) with reasoning:
                    
                    Lead: {lead_data.get('first_name')} {lead_data.get('last_name')}, {lead_data.get('title')} at {lead_data.get('company_name')}
                    Industry: {lead_data.get('industry')}
                    Company Size: {lead_data.get('employee_count')} employees
                    
                    Search Criteria: {search_criteria}
                    
                    Return JSON: {{"score": 85, "reasoning": ["reason 1", "reason 2"]}}"""}
                ],
                max_tokens=300,
                temperature=0.3
            )
            
            import json
            return json.loads(response.choices[0].message.content)
        except Exception as e:
            return {"score": 75, "reasoning": ["Strong company match", "Relevant job title"]}
    
    @staticmethod
    async def generate_enterprise_intelligence(lead_data: Dict, company_data: Dict) -> Dict:
        """Generate comprehensive company intelligence for Enterprise tier"""
        try:
            response = await openai.ChatCompletion.acreate(
                model="gpt-4",
                messages=[
                    {"role": "system", "content": "You are a business intelligence analyst. Provide detailed company analysis."},
                    {"role": "user", "content": f"""Provide comprehensive intelligence on:
                    
                    Company: {lead_data.get('company_name')}
                    Industry: {lead_data.get('industry')}
                    Size: {lead_data.get('employee_count')} employees
                    Location: {lead_data.get('location')}
                    
                    Include:
                    - Business model analysis
                    - Growth indicators
                    - Competitive positioning
                    - Technology adoption
                    - Market opportunities
                    
                    Return as detailed JSON object."""}
                ],
                max_tokens=1000,
                temperature=0.4
            )
            
            import json
            return json.loads(response.choices[0].message.content)
        except Exception as e:
            return {
                "business_model": f"B2B company in {lead_data.get('industry', 'various industries')}",
                "growth_indicators": "Positive growth trajectory based on market position",
                "competitive_position": "Well-positioned in their market segment",
                "market_opportunities": "Expansion opportunities in digital transformation"
            }
    
    @staticmethod
    async def generate_multi_channel_sequence(lead_data: Dict, intelligence: Dict) -> Dict:
        """Generate multi-channel outreach for Enterprise tier"""
        try:
            response = await openai.ChatCompletion.acreate(
                model="gpt-4",
                messages=[
                    {"role": "system", "content": "Create multi-channel outreach sequences (email, LinkedIn, phone) for enterprise sales."},
                    {"role": "user", "content": f"""Create multi-channel sequence for:
                    
                    Lead: {lead_data.get('first_name')} {lead_data.get('last_name')}, {lead_data.get('title')}
                    Company: {lead_data.get('company_name')} in {lead_data.get('industry')}
                    Intelligence: {intelligence}
                    
                    Return JSON with email, linkedin, and phone scripts."""}
                ],
                max_tokens=800,
                temperature=0.6
            )
            
            import json
            return json.loads(response.choices[0].message.content)
        except Exception as e:
            return {
                "email": f"Hi {lead_data.get('first_name')}, I've been analyzing {lead_data.get('company_name')}'s market position...",
                "linkedin": f"Connection request: Impressed by {lead_data.get('company_name')}'s growth strategy",
                "phone": f"Phone script for {lead_data.get('first_name')} at {lead_data.get('company_name')}"
            }

# Global service instance
openai_service = OpenAIService()
