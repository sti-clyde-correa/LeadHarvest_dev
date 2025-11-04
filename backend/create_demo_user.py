#!/usr/bin/env python3
"""
Script to create a demo user for LeadHarvest
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy.orm import Session
from app.core.database import SessionLocal, engine
from app.models.user import User
from app.core.auth import get_password_hash
from app.models import user, lead, search_query

# Create all tables
user.Base.metadata.create_all(bind=engine)
lead.Base.metadata.create_all(bind=engine)
search_query.Base.metadata.create_all(bind=engine)

def create_demo_user():
    db = SessionLocal()
    try:
        # Check if demo user already exists
        existing_user = db.query(User).filter(User.email == "demo@leadharvest.com").first()
        if existing_user:
            print("✅ Demo user already exists!")
            print(f"Email: demo@leadharvest.com")
            print(f"Password: demo123")
            print(f"Credits: {existing_user.credits}")
            return existing_user
        
        # Create demo user
        hashed_password = get_password_hash("demo123")
        demo_user = User(
            email="demo@leadharvest.com",
            hashed_password=hashed_password,
            credits=100  # Give demo user some credits
        )
        
        db.add(demo_user)
        db.commit()
        db.refresh(demo_user)
        
        print("✅ Demo user created successfully!")
        print(f"Email: demo@leadharvest.com")
        print(f"Password: demo123")
        print(f"Credits: {demo_user.credits}")
        
        return demo_user
        
    except Exception as e:
        print(f"❌ Error creating demo user: {e}")
        db.rollback()
        return None
    finally:
        db.close()

if __name__ == "__main__":
    create_demo_user()

