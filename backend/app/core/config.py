from pydantic_settings import BaseSettings
from typing import Optional, Dict, Any

class Settings(BaseSettings):
    # Database
    database_url: str = "sqlite:///./leadharvest.db"
    postgres_password: Optional[str] = None
    redis_url: str = "redis://localhost:6379"
    
    # Security
    secret_key: str = "your-super-secret-key-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    
    # Stripe
    stripe_secret_key: Optional[str] = None
    stripe_public_key: Optional[str] = None
    stripe_webhook_secret: Optional[str] = None
    
    # OpenAI
    openai_api_key: Optional[str] = None
    openai_model: str = "gpt-4"
    
    # Apollo.io API (Legacy - will be replaced by Lead411)
    apollo_api_key: Optional[str] = None
    apollo_base_url: str = "https://api.apollo.io/v1"
    
    # Lead411 API
    lead411_email: str = ""
    lead411_password: str = ""
    lead411_base_url: str = "https://api.lead411.com/v1"
    
    # SendGrid
    sendgrid_api_key: Optional[str] = None
    sendgrid_from_email: str = "noreply@leadharvest.org"
    sendgrid_reply_to: str = "support@leadharvest.org"
    
    # Email Verification (legacy)
    neverbounce_api_key: Optional[str] = None
    
    # Legacy Data Provider
    data_provider_api_key: Optional[str] = None
    data_provider_url: str = "https://api.dataprovider.com/v1"
    
    # Application
    max_leads_per_search: int = 100
    app_base_url: str = "http://localhost:3000"
    api_url: str = "http://localhost:8000"
    pro_pack_price: int = 14900
    pro_pack_credits: int = 100
    
    # Pricing Tiers
    pricing_tiers: Dict[str, Dict[str, Any]] = {
        "starter": {
            "price": 4900,
            "credits": 25,
            "name": "Starter Pack"
        },
        "pro": {
            "price": 14900,
            "credits": 100,
            "name": "Pro Pack"
        },
        "enterprise": {
            "price": 49900,
            "credits": 500,
            "name": "Enterprise Pack"
        }
    }
    
    # Development
    debug: bool = False
    environment: str = "production"
    
    class Config:
        env_file = ".env"
        case_sensitive = False
        env_file_encoding = 'utf-8'
        extra = "ignore"

settings = Settings()

