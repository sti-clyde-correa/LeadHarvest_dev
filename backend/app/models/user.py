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
    
    # Credit fields matching your database
    credits = Column(Integer, default=0, nullable=False)  # Legacy field
    basic_credits = Column(Integer, default=0, nullable=False)
    pro_credits = Column(Integer, default=0, nullable=False)
    enterprise_credits = Column(Integer, default=0, nullable=False)
    
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    credit_purchases = relationship("CreditPurchase", back_populates="user")
    credit_usage = relationship("CreditUsage", back_populates="user")

    def get_credit_balance(self, credit_type) -> int:
        """Get balance for specific credit type."""
        if hasattr(credit_type, 'value'):
            credit_type = credit_type.value
        
        if credit_type == "basic":
            return self.basic_credits
        elif credit_type == "pro":
            return self.pro_credits
        elif credit_type == "enterprise":
            return self.enterprise_credits
        return 0

    def add_credits(self, credit_type, amount: int):
        """Add credits of specific type."""
        if hasattr(credit_type, 'value'):
            credit_type = credit_type.value
            
        if credit_type == "basic":
            self.basic_credits += amount
        elif credit_type == "pro":
            self.pro_credits += amount
        elif credit_type == "enterprise":
            self.enterprise_credits += amount

    def deduct_credits(self, credit_type, amount: int) -> bool:
        """Deduct credits if sufficient balance exists."""
        if hasattr(credit_type, 'value'):
            credit_type = credit_type.value
            
        current_balance = self.get_credit_balance(credit_type)
        if current_balance >= amount:
            if credit_type == "basic":
                self.basic_credits -= amount
            elif credit_type == "pro":
                self.pro_credits -= amount
            elif credit_type == "enterprise":
                self.enterprise_credits -= amount
            return True
        return False

    def has_sufficient_credits(self, credit_type, amount: int) -> bool:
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
    status = Column(String(50), default="pending", nullable=False)  # pending, completed, failed
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    
    # Relationship
    user = relationship("User", back_populates="credit_purchases")
    
    def __repr__(self):
        return f"<CreditPurchase(id={self.id}, user_id={self.user_id}, type={self.credit_type}, credits={self.credits_purchased})>"


class CreditUsage(Base):
    __tablename__ = "credit_usage"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    credit_type = Column(Enum(CreditType), nullable=False)
    credits_used = Column(Integer, nullable=False)
    leads_found = Column(Integer, nullable=False)
    search_query_id = Column(Integer, ForeignKey("search_queries.id"), nullable=True)
    operation = Column(String(100), nullable=False)  # search, export, etc.
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    
    # Relationships
    user = relationship("User", back_populates="credit_usage")
    
    def __repr__(self):
        return f"<CreditUsage(id={self.id}, user_id={self.user_id}, type={self.credit_type}, used={self.credits_used})>"
