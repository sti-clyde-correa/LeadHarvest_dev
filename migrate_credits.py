"""
Database migration script to upgrade LeadHarvest to credit tier system
Run this script to upgrade your existing database schema
"""

from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from app.core.config import settings
from app.core.database import Base
from app.models.user import User, CreditPurchase, CreditUsage
import os

def create_migration_engine():
    """Create database engine for migration."""
    return create_engine(settings.database_url)

def run_migration():
    """Execute the database migration."""
    engine = create_migration_engine()
    
    print("🚀 Starting LeadHarvest credit tier migration...")
    
    with engine.connect() as conn:
        # Start transaction
        trans = conn.begin()
        
        try:
            print("📋 Step 1: Adding new credit columns to users table...")
            
            # Add new credit columns (preserve existing credits)
            migration_queries = [
                # Add new credit type columns
                """
                ALTER TABLE users 
                ADD COLUMN basic_credits INTEGER DEFAULT 0,
                ADD COLUMN pro_credits INTEGER DEFAULT 0,
                ADD COLUMN enterprise_credits INTEGER DEFAULT 0
                """,
                
                # Migrate existing credits to pro_credits (default tier)
                """
                UPDATE users 
                SET pro_credits = COALESCE(credits, 0)
                WHERE pro_credits = 0
                """,
                
                # Add indexes for performance
                """
                CREATE INDEX IF NOT EXISTS idx_users_basic_credits ON users(basic_credits);
                CREATE INDEX IF NOT EXISTS idx_users_pro_credits ON users(pro_credits);
                CREATE INDEX IF NOT EXISTS idx_users_enterprise_credits ON users(enterprise_credits);
                """
            ]
            
            for query in migration_queries:
                print(f"   Executing: {query[:50]}...")
                conn.execute(text(query))
            
            print("✅ Step 1 completed: User table updated")
            
            print("📋 Step 2: Creating credit_purchases table...")
            
            # Create credit_purchases table
            credit_purchases_sql = """
            CREATE TABLE IF NOT EXISTS credit_purchases (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                credit_type VARCHAR(50) NOT NULL,
                credits_purchased INTEGER NOT NULL,
                amount_paid INTEGER NOT NULL,
                stripe_session_id VARCHAR(255) UNIQUE NOT NULL,
                stripe_payment_intent_id VARCHAR(255),
                status VARCHAR(50) DEFAULT 'pending' NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
            """
            
            conn.execute(text(credit_purchases_sql))
            
            # Add indexes
            purchase_indexes = [
                "CREATE INDEX IF NOT EXISTS idx_credit_purchases_user_id ON credit_purchases(user_id)",
                "CREATE INDEX IF NOT EXISTS idx_credit_purchases_credit_type ON credit_purchases(credit_type)",
                "CREATE INDEX IF NOT EXISTS idx_credit_purchases_status ON credit_purchases(status)",
                "CREATE INDEX IF NOT EXISTS idx_credit_purchases_created_at ON credit_purchases(created_at)"
            ]
            
            for index_query in purchase_indexes:
                conn.execute(text(index_query))
            
            print("✅ Step 2 completed: credit_purchases table created")
            
            print("📋 Step 3: Creating credit_usage table...")
            
            # Create credit_usage table
            credit_usage_sql = """
            CREATE TABLE IF NOT EXISTS credit_usage (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                credit_type VARCHAR(50) NOT NULL,
                credits_used INTEGER NOT NULL,
                leads_found INTEGER NOT NULL,
                search_query_id INTEGER,
                operation VARCHAR(100) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id),
                FOREIGN KEY (search_query_id) REFERENCES search_queries(id)
            )
            """
            
            conn.execute(text(credit_usage_sql))
            
            # Add indexes
            usage_indexes = [
                "CREATE INDEX IF NOT EXISTS idx_credit_usage_user_id ON credit_usage(user_id)",
                "CREATE INDEX IF NOT EXISTS idx_credit_usage_credit_type ON credit_usage(credit_type)", 
                "CREATE INDEX IF NOT EXISTS idx_credit_usage_operation ON credit_usage(operation)",
                "CREATE INDEX IF NOT EXISTS idx_credit_usage_created_at ON credit_usage(created_at)"
            ]
            
            for index_query in usage_indexes:
                conn.execute(text(index_query))
                
            print("✅ Step 3 completed: credit_usage table created")
            
            print("📋 Step 4: Updating search_queries table...")
            
            # Add credit_type and credits_used columns to search_queries
            search_queries_updates = [
                "ALTER TABLE search_queries ADD COLUMN credit_type VARCHAR(50) DEFAULT 'pro'",
                "ALTER TABLE search_queries ADD COLUMN credits_used INTEGER DEFAULT 0"
            ]
            
            for query in search_queries_updates:
                try:
                    conn.execute(text(query))
                except Exception as e:
                    if "duplicate column name" not in str(e).lower():
                        raise e
                    print(f"   Column already exists, skipping...")
            
            print("✅ Step 4 completed: search_queries table updated")
            
            print("📋 Step 5: Updating leads table for enhanced data...")
            
            # Add enhancement_data column to leads table
            leads_updates = [
                "ALTER TABLE leads ADD COLUMN enhancement_data TEXT"
            ]
            
            for query in leads_updates:
                try:
                    conn.execute(text(query))
                except Exception as e:
                    if "duplicate column name" not in str(e).lower():
                        raise e
                    print(f"   Column already exists, skipping...")
            
            print("✅ Step 5 completed: leads table updated")
            
            # Commit transaction
            trans.commit()
            print("🎉 Migration completed successfully!")
            
            # Display summary
            print("\n📊 Migration Summary:")
            print("   ✅ Added basic_credits, pro_credits, enterprise_credits to users")
            print("   ✅ Migrated existing credits to pro_credits") 
            print("   ✅ Created credit_purchases table")
            print("   ✅ Created credit_usage table")
            print("   ✅ Added credit tracking to search_queries")
            print("   ✅ Added enhancement_data to leads")
            print("   ✅ Created all necessary indexes")
            
        except Exception as e:
            trans.rollback()
            print(f"❌ Migration failed: {e}")
            raise e

def verify_migration():
    """Verify that migration was successful."""
    engine = create_migration_engine()
    
    print("\n🔍 Verifying migration...")
    
    with engine.connect() as conn:
        try:
            # Check users table columns
            result = conn.execute(text("PRAGMA table_info(users)"))
            columns = [row[1] for row in result.fetchall()]
            
            required_user_columns = ['basic_credits', 'pro_credits', 'enterprise_credits']
            missing_columns = [col for col in required_user_columns if col not in columns]
            
            if missing_columns:
                print(f"❌ Missing user columns: {missing_columns}")
                return False
            
            # Check that new tables exist
            tables_to_check = ['credit_purchases', 'credit_usage']
            for table in tables_to_check:
                result = conn.execute(text(f"SELECT name FROM sqlite_master WHERE type='table' AND name='{table}'"))
                if not result.fetchone():
                    print(f"❌ Missing table: {table}")
                    return False
            
            # Check sample data migration
            result = conn.execute(text("SELECT COUNT(*) FROM users WHERE pro_credits > 0 AND credits > 0"))
            migrated_users = result.fetchone()[0]
            
            print("✅ Migration verification passed!")
            print(f"   📈 {migrated_users} users with migrated credits")
            print("   📋 All required tables and columns present")
            
            return True
            
        except Exception as e:
            print(f"❌ Verification failed: {e}")
            return False

def create_sample_data():
    """Create sample credit purchases for testing."""
    engine = create_migration_engine()
    
    print("\n🧪 Creating sample data for testing...")
    
    with engine.connect() as conn:
        # Add sample credit purchases
        sample_purchases = [
            ("1", "pro", "100", "14900", "test_session_1", "completed"),
            ("1", "basic", "25", "5000", "test_session_2", "completed")
        ]
        
        for user_id, credit_type, credits, amount, session_id, status in sample_purchases:
            try:
                insert_sql = """
                INSERT INTO credit_purchases 
                (user_id, credit_type, credits_purchased, amount_paid, stripe_session_id, status)
                VALUES (?, ?, ?, ?, ?, ?)
                """
                conn.execute(text(insert_sql), (user_id, credit_type, credits, amount, session_id, status))
            except Exception as e:
                print(f"   Sample data already exists or error: {e}")
        
        conn.commit()
        print("✅ Sample data created")

if __name__ == "__main__":
    print("LeadHarvest Credit Tier Migration")
    print("=" * 50)
    
    # Run migration
    run_migration()
    
    # Verify migration
    if verify_migration():
        print("\n🚀 Migration successful! Your LeadHarvest system now supports:")
        print("   💎 Basic Credits ($2.00/lead)")
        print("   ⭐ Pro Credits ($1.49/lead)")
        print("   🏢 Enterprise Credits ($1.00/lead)")
        
        # Ask if user wants sample data
        import sys
        if len(sys.argv) > 1 and sys.argv[1] == "--sample-data":
            create_sample_data()
        
        print("\n✅ Ready to restart your application with the new credit system!")
    else:
        print("\n❌ Migration verification failed. Please check the errors above.")
        exit(1)

