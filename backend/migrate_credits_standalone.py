import sqlite3
import os
from datetime import datetime

def migrate_database():
    db_path = "leadharvest.db"
    
    if not os.path.exists(db_path):
        print("Database file not found. Creating new database...")
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        print("Starting migration...")
        
        # Check if new columns already exist
        cursor.execute("PRAGMA table_info(users)")
        columns = [col[1] for col in cursor.fetchall()]
        
        # Add new credit columns if they don't exist
        for col in ['basic_credits', 'pro_credits', 'enterprise_credits']:
            if col not in columns:
                cursor.execute(f"ALTER TABLE users ADD COLUMN {col} INTEGER DEFAULT 0")
                print(f"Added {col} column")
        
        # Migrate existing credits to pro_credits
        cursor.execute("UPDATE users SET pro_credits = credits WHERE pro_credits = 0 AND credits > 0")
        migrated = cursor.rowcount
        if migrated > 0:
            print(f"Migrated credits for {migrated} users")
        
        # Create new tables
        cursor.execute("""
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
        """)
        print("Created credit_purchases table")
        
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS credit_usage (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                credit_type VARCHAR(50) NOT NULL,
                credits_used INTEGER NOT NULL,
                leads_found INTEGER NOT NULL,
                search_query_id INTEGER,
                operation VARCHAR(100) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
        """)
        print("Created credit_usage table")
        
        # Update existing tables
        try:
            cursor.execute("ALTER TABLE search_queries ADD COLUMN credit_type VARCHAR(50) DEFAULT 'pro'")
            cursor.execute("ALTER TABLE search_queries ADD COLUMN credits_used INTEGER DEFAULT 0")
            print("Updated search_queries table")
        except sqlite3.OperationalError as e:
            if "duplicate column name" in str(e):
                print("search_queries columns already exist")
            else:
                raise e
        
        try:
            cursor.execute("ALTER TABLE leads ADD COLUMN enhancement_data TEXT")
            print("Updated leads table")
        except sqlite3.OperationalError as e:
            if "duplicate column name" in str(e):
                print("leads enhancement_data column already exists")
            else:
                raise e
        
        conn.commit()
        print("Migration completed successfully!")
        
        # Verify migration
        cursor.execute("PRAGMA table_info(users)")
        final_columns = [col[1] for col in cursor.fetchall()]
        print(f"Final user table columns: {final_columns}")
        
    except Exception as e:
        conn.rollback()
        print(f"Migration failed: {e}")
        raise e
    finally:
        conn.close()

if __name__ == "__main__":
    migrate_database()
