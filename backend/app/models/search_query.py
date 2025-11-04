from sqlalchemy import Column, Integer, String, DateTime, Text, ForeignKey, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base

class SearchQuery(Base):
    __tablename__ = "search_queries"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    filters_json = Column(JSON, nullable=False)  # Store search filters as JSON
    status = Column(String(50), default="pending", nullable=False)  # pending, processing, completed, failed
    total_leads_found = Column(Integer, default=0, nullable=False)
    valid_leads_count = Column(Integer, default=0, nullable=False)
    credits_used = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    
    # Relationships
    user = relationship("User")
    leads = relationship("Lead", back_populates="search_query")
    
    def __repr__(self):
        return f"<SearchQuery(id={self.id}, user_id={self.user_id}, status='{self.status}')>"
