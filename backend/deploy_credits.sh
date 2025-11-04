#!/bin/bash

# LeadHarvest Credit Tier System Deployment Script
# This script deploys the new credit tier functionality

echo "🚀 Deploying LeadHarvest Credit Tier System"
echo "============================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if we're in the right directory
if [ ! -f "backend/main.py" ] || [ ! -f "frontend/package.json" ]; then
    print_error "Please run this script from the root directory of your LeadHarvest project"
    exit 1
fi

print_status "Starting deployment process..."

# 1. Backup current database
print_status "Step 1: Backing up current database..."
if [ -f "backend/leadharvest.db" ]; then
    cp backend/leadharvest.db backend/leadharvest.db.backup.$(date +%Y%m%d_%H%M%S)
    print_success "Database backed up"
else
    print_warning "No existing database found to backup"
fi

# 2. Update backend models
print_status "Step 2: Updating backend models..."

# Create the enhanced user model
cat > backend/app/models/user.py << 'EOF'
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, Enum, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
import enum
from app.core.database import Base

class CreditType(enum.Enum):
    BASIC = "basic"
    PRO = "pro"
    ENTERPRISE = "enterprise"

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    
    # Separate credit fields for each tier
    basic_credits = Column(Integer, default=0, nullable=False)
    pro_credits = Column(Integer, default=0, nullable=False)
    enterprise_credits = Column(Integer, default=0, nullable=False)
    
    # Legacy field for backward compatibility
    credits = Column(Integer, default=0, nullable=False)
    
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    credit_purchases = relationship("CreditPurchase", back_populates="user")
    credit_usage = relationship("CreditUsage", back_populates="user")
    
    def get_credit_balance(self, credit_type: CreditType) -> int:
        """Get balance for specific credit type."""
        if credit_type == CreditType.BASIC:
            return self.basic_credits
        elif credit_type == CreditType.PRO:
            return self.pro_credits
        elif credit_type == CreditType.ENTERPRISE:
            return self.enterprise_credits
        return 0
    
    def add_credits(self, credit_type: CreditType, amount: int):
        """Add credits of specific type."""
        if credit_type == CreditType.BASIC:
            self.basic_credits += amount
        elif credit_type == CreditType.PRO:
            self.pro_credits += amount
        elif credit_type == CreditType.ENTERPRISE:
            self.enterprise_credits += amount
    
    def deduct_credits(self, credit_type: CreditType, amount: int) -> bool:
        """Deduct credits if sufficient balance exists."""
        current_balance = self.get_credit_balance(credit_type)
        if current_balance >= amount:
            if credit_type == CreditType.BASIC:
                self.basic_credits -= amount
            elif credit_type == CreditType.PRO:
                self.pro_credits -= amount
            elif credit_type == CreditType.ENTERPRISE:
                self.enterprise_credits -= amount
            return True
        return False
    
    def has_sufficient_credits(self, credit_type: CreditType, amount: int) -> bool:
        """Check if user has sufficient credits of specific type."""
        return self.get_credit_balance(credit_type) >= amount
    
    @property 
    def total_credits(self):
        """Total credits across all tiers."""
        return self.basic_credits + self.pro_credits + self.enterprise_credits
    
    def __repr__(self):
        return f"<User(id={self.id}, email='{self.email}', basic={self.basic_credits}, pro={self.pro_credits}, enterprise={self.enterprise_credits})>"

class CreditPurchase(Base):
    __tablename__ = "credit_purchases"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    credit_type = Column(Enum(CreditType), nullable=False)
    credits_purchased = Column(Integer, nullable=False)
    amount_paid = Column(Integer, nullable=False)  # Amount in cents
    stripe_session_id = Column(String(255), unique=True, nullable=False)
    stripe_payment_intent_id = Column(String(255), nullable=True)
    status = Column(String(50), default="pending", nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    
    # Relationship
    user = relationship("User", back_populates="credit_purchases")

class CreditUsage(Base):
    __tablename__ = "credit_usage"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    credit_type = Column(Enum(CreditType), nullable=False)
    credits_used = Column(Integer, nullable=False)
    leads_found = Column(Integer, nullable=False)
    search_query_id = Column(Integer, ForeignKey("search_queries.id"), nullable=True)
    operation = Column(String(100), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    
    # Relationships
    user = relationship("User", back_populates="credit_usage")
EOF

print_success "Backend models updated"

# 3. Run database migration
print_status "Step 3: Running database migration..."
cd backend
python3 - << 'EOF'
# Inline Python script for migration
import sys
import os
sys.path.append(os.getcwd())

from sqlalchemy import create_engine, text
from app.core.config import settings

def migrate_database():
    engine = create_engine(settings.database_url)
    
    with engine.connect() as conn:
        trans = conn.begin()
        
        try:
            # Add new credit columns to users table
            migration_queries = [
                """
                ALTER TABLE users 
                ADD COLUMN basic_credits INTEGER DEFAULT 0
                """,
                """
                ALTER TABLE users 
                ADD COLUMN pro_credits INTEGER DEFAULT 0
                """,
                """
                ALTER TABLE users 
                ADD COLUMN enterprise_credits INTEGER DEFAULT 0
                """,
                # Migrate existing credits to pro_credits
                """
                UPDATE users 
                SET pro_credits = COALESCE(credits, 0)
                WHERE pro_credits = 0
                """
            ]
            
            for query in migration_queries:
                try:
                    conn.execute(text(query))
                    print(f"✅ Executed: {query[:30]}...")
                except Exception as e:
                    if "duplicate column name" not in str(e).lower():
                        raise e
                    print(f"   Column already exists, skipping...")
            
            # Create new tables
            tables = [
                """
                CREATE TABLE IF NOT EXISTS credit_purchases (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    credit_type VARCHAR(50) NOT NULL,
                    credits_purchased INTEGER NOT NULL,
                    amount_paid INTEGER NOT NULL,
                    stripe_session_id VARCHAR(255) UNIQUE NOT NULL,
                    stripe_payment_intent_id VARCHAR(255),
                    status VARCHAR(50) DEFAULT 'pending',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users(id)
                )
                """,
                """
                CREATE TABLE IF NOT EXISTS credit_usage (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    credit_type VARCHAR(50) NOT NULL,
                    credits_used INTEGER NOT NULL,
                    leads_found INTEGER NOT NULL,
                    search_query_id INTEGER,
                    operation VARCHAR(100) NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users(id),
                    FOREIGN KEY (search_query_id) REFERENCES search_queries(id)
                )
                """
            ]
            
            for table_sql in tables:
                conn.execute(text(table_sql))
                print("✅ Created table")
            
            # Update existing tables
            try:
                conn.execute(text("ALTER TABLE search_queries ADD COLUMN credit_type VARCHAR(50) DEFAULT 'pro'"))
                conn.execute(text("ALTER TABLE search_queries ADD COLUMN credits_used INTEGER DEFAULT 0"))
                conn.execute(text("ALTER TABLE leads ADD COLUMN enhancement_data TEXT"))
            except Exception as e:
                if "duplicate column name" not in str(e).lower():
                    raise e
                print("   Columns already exist, skipping...")
            
            trans.commit()
            print("✅ Database migration completed successfully!")
            
        except Exception as e:
            trans.rollback()
            print(f"❌ Migration failed: {e}")
            raise e

if __name__ == "__main__":
    migrate_database()
EOF

cd ..
print_success "Database migration completed"

# 4. Update frontend API integration
print_status "Step 4: Updating frontend API integration..."

# Update the API service to include credit type selection
cat > frontend/src/services/api.ts << 'EOF'
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://3.239.227.104:8000'

export type CreditType = 'basic' | 'pro' | 'enterprise'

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
  
  // Enhanced lead endpoints with credit types
  leads: {
    search: async (filters: any, creditType: CreditType, token: string) => {
      const response = await fetch(`${API_BASE_URL}/api/v1/leads/search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          filters: filters,
          credit_type: creditType,
          max_results: 50
        })
      })
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Lead search failed' }))
        throw new Error(error.detail || 'Lead search failed')
      }
      return response.json()
    },
    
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
    
    exportCSV: async (queryId: number, token: string) => {
      const response = await fetch(`${API_BASE_URL}/api/v1/leads/export/csv?query_id=${queryId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      })
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Export failed' }))
        throw new Error(error.detail || 'Export failed')
      }
      return response.blob()
    }
  },
  
  // Enhanced credits endpoints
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
    },
    
    checkAvailability: async (creditType: CreditType, creditsNeeded: number, token: string) => {
      const response = await fetch(`${API_BASE_URL}/api/v1/credits/check/${creditType}?credits_needed=${creditsNeeded}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Failed to check credits' }))
        throw new Error(error.detail || 'Failed to check credits')
      }
      return response.json()
    }
  },
  
  // Enhanced checkout endpoints for credit tiers
  checkout: {
    createSession: async (creditType: CreditType, successUrl: string, cancelUrl: string, token: string) => {
      const response = await fetch(`${API_BASE_URL}/api/v1/checkout/session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          credit_type: creditType,
          success_url: successUrl,
          cancel_url: cancelUrl
        })
      })
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Checkout failed' }))
        throw new Error(error.detail || 'Checkout failed')
      }
      return response.json()
    }
  }
}

// Helper function to get auth token
const getToken = () => localStorage.getItem('token')

export { api, getToken }
EOF

print_success "Frontend API integration updated"

# 5. Restart services
print_status "Step 5: Restarting services..."

# Kill existing processes
pkill -f "uvicorn.*main:app" 2>/dev/null || true
pkill -f "npm.*dev" 2>/dev/null || true
pkill -f "vite" 2>/dev/null || true

print_success "Stopped existing services"

# Start backend
print_status "Starting backend server..."
cd backend
nohup python3 -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload > ../logs/backend.log 2>&1 &
BACKEND_PID=$!
echo $BACKEND_PID > ../logs/backend.pid

sleep 3

# Check if backend started successfully
if ps -p $BACKEND_PID > /dev/null; then
    print_success "Backend started successfully (PID: $BACKEND_PID)"
else
    print_error "Backend failed to start. Check ../logs/backend.log for errors"
    exit 1
fi

cd ..

# Start frontend
print_status "Starting frontend server..."
cd frontend
nohup npm run dev > ../logs/frontend.log 2>&1 &
FRONTEND_PID=$!
echo $FRONTEND_PID > ../logs/frontend.pid

sleep 5

# Check if frontend started successfully
if ps -p $FRONTEND_PID > /dev/null; then
    print_success "Frontend started successfully (PID: $FRONTEND_PID)"
else
    print_error "Frontend failed to start. Check ../logs/frontend.log for errors"
    exit 1
fi

cd ..

# 6. Final verification
print_status "Step 6: Verifying deployment..."

# Test backend health
if curl -s http://localhost:8000/ > /dev/null; then
    print_success "Backend is responding"
else
    print_warning "Backend may not be fully ready yet"
fi

# Test frontend
if curl -s http://localhost:3000/ > /dev/null; then
    print_success "Frontend is responding" 
else
    print_warning "Frontend may not be fully ready yet"
fi

# Create logs directory if it doesn't exist
mkdir -p logs

echo ""
echo "🎉 Deployment Complete!"
echo "======================"
print_success "LeadHarvest Credit Tier System is now deployed!"
echo ""
echo "🌐 Access your application:"
echo "   Frontend: http://3.239.227.104:3000/"
echo "   Backend API: http://3.239.227.104:8000/"
echo "   API Docs: http://3.239.227.104:8000/docs"
echo ""
echo "💎 New Credit Tiers Available:"
echo "   • Basic Credits: \$2.00/lead (25 credits for \$50)"
echo "   • Pro Credits: \$1.49/lead (100 credits for \$149)"  
echo "   • Enterprise Credits: \$1.00/lead (500 credits for \$500)"
echo ""
echo "📋 Service Status:"
echo "   Backend PID: $BACKEND_PID"
echo "   Frontend PID: $FRONTEND_PID"
echo "   Logs: ./logs/"
echo ""
echo "📝 Next Steps:"
echo "   1. Test credit purchase flow"
echo "   2. Verify lead search with different credit types"
echo "   3. Configure Stripe webhook URL if using production"
echo "   4. Update your domain settings"
echo ""
print_success "Ready for business! 🚀"

