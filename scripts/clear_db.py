import os
import sys
import bcrypt
import uuid
import sqlite3

# Add the parent directory to sys.path to allow importing from app
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app.services.auth.client_manager import get_db_connection

def get_password_hash(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')

def clear_and_seed():
    print("Clearing Postgres tables...")
    try:
        with get_db_connection() as conn:
            # Pyscopg3 or pymysql cursor?
            cur = conn.cursor() if hasattr(conn, "cursor") else conn.execute("SELECT 1")
            
            # Since we know it's postgres due to USE_LOCAL_DB=false
            conn.execute("TRUNCATE TABLE usage_logs, chat_threads, tenant_files, users, tenants CASCADE;")
            
            # Insert master tenant
            conn.execute(
                "INSERT INTO tenants (id, name, api_key) VALUES (%s, %s, %s)",
                ("master", "Master System", f"sk-rag-{uuid.uuid4().hex}")
            )
            
            # Insert demo tenant
            conn.execute(
                "INSERT INTO tenants (id, name, api_key) VALUES (%s, %s, %s)",
                ("demo_company", "Enterprise Demo", f"sk-rag-{uuid.uuid4().hex}")
            )
            
            # Insert badsfarmil as super admin
            conn.execute(
                "INSERT INTO users (username, password_hash, tenant_id, role, status) VALUES (%s, %s, %s, %s, %s)",
                ("badsfarmil", get_password_hash("badsfarmil232615"), "master", "super_admin", "approved")
            )
            print("Created super admin: badsfarmil")
            
            # Insert farmil as tenant admin
            conn.execute(
                "INSERT INTO users (username, password_hash, tenant_id, role, status) VALUES (%s, %s, %s, %s, %s)",
                ("farmil", get_password_hash("farmil232615"), "demo_company", "tenant_admin", "approved")
            )
            print("Created tenant admin: farmil")
            
            # Insert demo user
            conn.execute(
                "INSERT INTO users (username, password_hash, tenant_id, role, status) VALUES (%s, %s, %s, %s, %s)",
                ("demo@enterprise.com", get_password_hash("demo"), "demo_company", "regular_user", "approved")
            )
            print("Created regular user: demo@enterprise.com")

        print("Postgres Database cleared and seeded successfully.")
    except Exception as e:
        print(f"Error during db operations: {e}")

    # Clear SQLite checkpoints.db
    db_path = os.path.join(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')), 'checkpoints.db')
    if os.path.exists(db_path):
        try:
            conn = sqlite3.connect(db_path)
            with conn:
                conn.execute("DELETE FROM checkpoint_writes")
                conn.execute("DELETE FROM checkpoint_blobs")
                conn.execute("DELETE FROM checkpoints")
            conn.close()
            print("Cleared checkpoints.db (Chat history cleared)")
        except Exception as e:
            print(f"Could not clear sqlite db: {e}")
            
if __name__ == "__main__":
    clear_and_seed()
