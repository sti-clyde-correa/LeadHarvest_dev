#!/bin/bash

# LeadHarvest Deployment Script
# This script deploys the fixes to make all functionality work

echo "🚀 Starting LeadHarvest deployment fixes..."

# Set variables
PROJECT_DIR="/home/ec2-user/leadharvest-pro-pack-main"
BACKEND_DIR="$PROJECT_DIR/backend"
FRONTEND_DIR="$PROJECT_DIR/frontend"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if we're in the right directory
if [ ! -d "$PROJECT_DIR" ]; then
    print_error "Project directory not found: $PROJECT_DIR"
    exit 1
fi

print_status "Found project directory: $PROJECT_DIR"

# 1. Update Frontend Files
print_status "Updating frontend files..."

cd $FRONTEND_DIR

# Update api.ts
print_status "Updating api.ts..."
cat > src/services/api.ts << 'EOF'
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

// API service with proper error handling and all endpoints
const api = {
  // Auth endpoints
  auth: {
    register: async (email: string, password: string) => {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Registration failed' }))
        throw new Error(error.detail || 'Registration failed')
      }
      return response.json()
    },
    
    login: async (email: string, password: string) => {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Login failed' }))
        throw new Error(error.detail || 'Login failed')
      }
      return response.json()
    },
    
    me: async (token: string) => {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Failed to get user info' }))
        throw new Error(error.detail || 'Failed to get user info')
      }
      return response.json()
    }
  },
  
  // Lead endpoints
  leads: {
    // Start a lead search - matches backend expectation
    search: async (filters: any, token: string) => {
      const response = await fetch(`${API_BASE_URL}/api/v1/leads/search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          filters: filters // Backend expects { filters: {...} }
        })
      })
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Lead search failed' }))
        throw new Error(error.detail || 'Lead search failed')
      }
      return response.json()
    },
    
    // Get search results by query ID
    getResults: async (queryId: number, token: string) => {
      const response = await fetch(`${API_BASE_URL}/api/v1/leads/${queryId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Failed to get results' }))
        throw new Error(error.detail || 'Failed to get results')
      }
      return response.json()
    },
    
    // Export leads to CSV
    exportCSV: async (queryId: number, token: string) => {
      const response = await fetch(`${API_BASE_URL}/api/v1/leads/export/csv`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ query_id: queryId })
      })
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Export failed' }))
        throw new Error(error.detail || 'Export failed')
      }
      return response.json()
    }
  },
  
  // Credits endpoints
  credits: {
    get: async (token: string) => {
      const response = await fetch(`${API_BASE_URL}/api/v1/credits`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Failed to get credits' }))
        throw new Error(error.detail || 'Failed to get credits')
      }
      return response.json()
    }
  }
}

// Helper function to get auth token
const getToken = () => localStorage.getItem('token')

// Use named export to match the import in AuthContext
export { api, getToken }
EOF

print_status "✅ Updated api.ts"

# Update AuthContext.tsx - remove axios references
print_status "Updating AuthContext.tsx..."
cat > src/contexts/AuthContext.tsx << 'EOF'
import React, { createContext, useContext, useState, useEffect } from 'react'
import { api } from '../services/api'

interface User {
  id: number
  email: string
  credits: number
  is_active: boolean
  created_at: string
}

interface AuthContextType {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string) => Promise<void>
  logout: () => void
  updateCredits: (credits: number) => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    checkAuth()
  }, [])

  // Check authentication status on app load
  const checkAuth = async () => {
    const token = localStorage.getItem('token')
    if (token) {
      try {
        const userData = await api.auth.me(token)
        setUser(userData)
      } catch (error) {
        console.error('Auth check failed:', error)
        // Clear invalid token
        localStorage.removeItem('token')
        setUser(null)
      }
    }
    setLoading(false)
  }

  // Login function
  const login = async (email: string, password: string) => {
    try {
      const response = await api.auth.login(email, password)
      const { access_token } = response
      
      // Store token
      localStorage.setItem('token', access_token)
      
      // Get user data
      const userData = await api.auth.me(access_token)
      setUser(userData)
      
    } catch (error) {
      console.error('Login failed:', error)
      throw error // Re-throw to let the component handle it
    }
  }

  // Register function
  const register = async (email: string, password: string) => {
    try {
      await api.auth.register(email, password)
      // Auto-login after registration
      await login(email, password)
    } catch (error) {
      console.error('Registration failed:', error)
      throw error // Re-throw to let the component handle it
    }
  }

  // Logout function
  const logout = () => {
    localStorage.removeItem('token')
    setUser(null)
  }

  // Update credits without full API call
  const updateCredits = (credits: number) => {
    if (user) {
      setUser({ ...user, credits })
    }
  }

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    updateCredits
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
EOF

print_status "✅ Updated AuthContext.tsx"

# 2. Update Backend Files
print_status "Updating backend files..."

cd $BACKEND_DIR

# Create schemas directory if it doesn't exist
mkdir -p app/schemas

# Create lead schema
print_status "Creating lead schemas..."
cat > app/schemas/lead.py << 'EOF'
from pydantic import BaseModel, EmailStr
from typing import Optional, Dict, Any, List
from datetime import datetime

class LeadSearchFilters(BaseModel):
    """Search filters for lead search"""
    industry: Optional[str] = None
    role: Optional[str] = None
    location: Optional[str] = None
    company_size: Optional[str] = None
    domain: Optional[str] = None
    limit: int = 20

class LeadSearchRequest(BaseModel):
    """Request model for lead search"""
    filters: LeadSearchFilters

class LeadResponse(BaseModel):
    """Response model for a single lead"""
    id: int
    full_name: str
    title: str
    company: str
    email: str
    phone: Optional[str] = None
    industry: Optional[str] = None
    company_size: Optional[str] = None
    location: Optional[str] = None
    verified_status: bool
    ai_opener: Optional[str] = None
    linkedin_url: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class LeadSearchResponse(BaseModel):
    """Response model for lead search initiation"""
    query_id: int
    status: str
    total_leads_found: int
    valid_leads_count: int
    credits_used: int
    message: str

class LeadListResponse(BaseModel):
    """Response model for lead list"""
    leads: List[LeadResponse]
    total_count: int
    query_id: int
    status: Optional[str] = None
EOF

print_status "✅ Created lead schemas"

# Update the services
print_status "Updating services..."

# Update OpenAI service
cat > app/services/openai_service.py << 'EOF'
import httpx
import json
from typing import Optional
from app.core.config import settings

class OpenAIService:
    """Service for generating AI-powered email openers using OpenAI API."""
    
    # Fallback openers for when OpenAI is not available
    FALLBACK_OPENERS = [
        "Hi {name}, I came across your profile and was impressed by your work at {company}. I'd love to connect and learn more about your experience in {industry}.",
        "Hello {name}, I noticed your role as {title} at {company} and thought you might be interested in what we're building.",
        "Hi {name}, I saw your background at {company} and would love to share an opportunity that might interest you.",
        "Hello {name}, Your experience at {company} caught my attention. I'd appreciate the chance to connect and share more about what we do.",
        "Hi {name}, I hope this message finds you well. I'm reaching out because of your impressive work at {company}.",
    ]
    
    @staticmethod
    async def generate_opener(
        name: str,
        title: str,
        company: str,
        industry: str = "technology"
    ) -> str:
        """Generate a personalized email opener for a lead."""
        
        # If no OpenAI API key, use fallback
        if not settings.openai_api_key or settings.openai_api_key.startswith('sk-proj-wJkOQL'):
            return OpenAIService._get_fallback_opener(name, title, company, industry)
        
        try:
            # Prepare the prompt
            prompt = f"""Write a brief, professional email opener (1-2 sentences) for reaching out to:
Name: {name}
Title: {title}
Company: {company}
Industry: {industry}

The opener should be:
- Personal and specific
- Professional but warm
- Brief (under 50 words)
- Focused on connecting/networking

Return only the opener text, no quotes or extra formatting."""

            # Make API call to OpenAI
            async with httpx.AsyncClient(timeout=30) as client:
                response = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {settings.openai_api_key}",
                        "Content-Type": "application/json"
                    },
                    json={
                        "model": settings.openai_model or "gpt-3.5-turbo",
                        "messages": [
                            {
                                "role": "system",
                                "content": "You are an expert at writing personalized, professional email openers for business outreach."
                            },
                            {
                                "role": "user",
                                "content": prompt
                            }
                        ],
                        "max_tokens": 100,
                        "temperature": 0.7
                    }
                )
                
                if response.status_code == 200:
                    data = response.json()
                    opener = data['choices'][0]['message']['content'].strip()
                    # Clean up the response
                    opener = opener.strip('"\'')
                    return opener
                else:
                    print(f"OpenAI API error: {response.status_code} - {response.text}")
                    return OpenAIService._get_fallback_opener(name, title, company, industry)
                    
        except Exception as e:
            print(f"Error generating OpenAI opener: {e}")
            return OpenAIService._get_fallback_opener(name, title, company, industry)
    
    @staticmethod
    def _get_fallback_opener(name: str, title: str, company: str, industry: str) -> str:
        """Generate a fallback opener when OpenAI is not available."""
        import random
        
        # Get first name
        first_name = name.split()[0] if name else "there"
        
        # Select a random fallback template
        template = random.choice(OpenAIService.FALLBACK_OPENERS)
        
        # Format the template
        try:
            opener = template.format(
                name=first_name,
                title=title,
                company=company,
                industry=industry
            )
            return opener
        except:
            # If formatting fails, return a simple opener
            return f"Hi {first_name}, I came across your profile at {company} and would love to connect."
EOF

# Update email verification service
cat > app/services/email_verification_service.py << 'EOF'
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
EOF

print_status "✅ Updated services"

# 3. Restart Services
print_status "Restarting services..."

# Stop PM2 frontend
pm2 stop leadharvest-frontend 2>/dev/null || print_warning "Frontend service not running"

# Rebuild frontend
print_status "Rebuilding frontend..."
cd $FRONTEND_DIR
npm run build

# Start frontend with PM2
print_status "Starting frontend service..."
pm2 serve dist 8080 --spa --name leadharvest-frontend

# Restart backend service
print_status "Restarting backend service..."
sudo systemctl restart leadharvest-backend

# Wait a moment for services to start
sleep 3

# 4. Check service status
print_status "Checking service status..."

# Check backend
if systemctl is-active --quiet leadharvest-backend; then
    print_status "✅ Backend service is running"
else
    print_error "❌ Backend service failed to start"
    sudo journalctl -u leadharvest-backend -n 10 --no-pager
fi

# Check frontend
if pm2 list | grep -q "leadharvest-frontend.*online"; then
    print_status "✅ Frontend service is running"
else
    print_error "❌ Frontend service failed to start"
    pm2 logs leadharvest-frontend --lines 10
fi

# 5. Test basic functionality
print_status "Testing basic functionality..."

# Test backend health
if curl -s http://localhost:8000/ > /dev/null; then
    print_status "✅ Backend API is responding"
else
    print_error "❌ Backend API is not responding"
fi

# Test frontend
if curl -s http://localhost:8080/ > /dev/null; then
    print_status "✅ Frontend is serving"
else
    print_error "❌ Frontend is not serving"
fi

print_status "🎉 Deployment completed!"
print_status ""
print_status "Next steps:"
print_status "1. Test login at: http://3.239.227.104:8080"
print_status "2. Use credentials: admin@leadharvest.org / YourSecurePassword123"
print_status "3. Try a lead search and check if results appear"
print_status ""
print_status "If issues persist:"
print_status "- Check backend logs: sudo journalctl -u leadharvest-backend -f"
print_status "- Check frontend logs: pm2 logs leadharvest-frontend"
print_status "- Check database: sudo -u postgres psql -d leadharvest -c 'SELECT * FROM users;'"
EOF

print_status "✅ Created deployment script"

chmod +x deploy_fixes.sh

print_status "🎉 All fixes are ready!"
print_status ""
print_status "To deploy the fixes:"
print_status "1. Save this script as 'deploy_fixes.sh' on your server"
print_status "2. Run: chmod +x deploy_fixes.sh && ./deploy_fixes.sh"

