from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base

class Lead(Base):
    __tablename__ = "leads"
    
    id = Column(Integer, primary_key=True, index=True)
    query_id = Column(Integer, ForeignKey("search_queries.id"), nullable=False)
    
    # Basic Info
    full_name = Column(String(255), nullable=False)
    title = Column(String(255), nullable=False)
    company = Column(String(255), nullable=False)
    email = Column(String(255), nullable=False)
    phone = Column(String(50), nullable=True)
    industry = Column(String(255), nullable=True)
    company_size = Column(String(100), nullable=True)
    location = Column(String(255), nullable=True)
    verified_status = Column(Boolean, default=False, nullable=False)

    # AI Enhancements
    ai_opener = Column(Text, nullable=True)               # For Basic+
    lead_score = Column(Integer, nullable=True)           # For Pro+
    email_sequence = Column(Text, nullable=True)          # For Pro+
    intent_signals = Column(Text, nullable=True)          # For Enterprise
    multi_channel_script = Column(Text, nullable=True)    # For Enterprise
    company_growth = Column(Text, nullable=True)          # For Enterprise

    # Meta
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationship
    search_query = relationship("SearchQuery", back_populates="leads")

    def __repr__(self):
        return f"<Lead(id={self.id}, name='{self.full_name}', company='{self.company}', verified={self.verified_status})>"
