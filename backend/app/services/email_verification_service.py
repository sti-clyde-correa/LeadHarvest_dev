import re
from typing import List, Dict

class EmailVerificationService:
    """Service for email verification using basic methods."""
    
    @staticmethod
    def is_valid_email_format(email: str) -> bool:
        """Check if email has valid format using regex."""
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        return re.match(pattern, email) is not None
    
    @staticmethod
    def is_business_email(email: str) -> bool:
        """Check if email appears to be a business email (not free providers)."""
        free_providers = [
            'gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 
            'aol.com', 'icloud.com', 'live.com', 'msn.com'
        ]
        
        domain = email.split('@')[1].lower() if '@' in email else ''
        return domain not in free_providers
    
    @staticmethod
    async def verify_bulk_emails(emails: List[str]) -> Dict[str, bool]:
        """Verify multiple emails efficiently."""
        results = {}
        
        for email in emails:
            try:
                valid_format = EmailVerificationService.is_valid_email_format(email)
                is_business = EmailVerificationService.is_business_email(email)
                # Consider business emails more valuable
                results[email] = valid_format and is_business
            except Exception as e:
                print(f"Error verifying {email}: {e}")
                results[email] = False
        
        return results
