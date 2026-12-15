import re
import sqlite3
import uuid
import concurrent.futures
import logfire
import bcrypt
import pymysql
from psycopg import Connection
from app.config import settings

_mysql_fallback_logged = False
_active_local_dialect = None


def get_password_hash(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')


class MySQLConnectionWrapper:
    def __init__(self, host=None, user=None, password=None, database=None, port=None):
        host = host or settings.MYSQL_HOST
        user = user or settings.MYSQL_USER
        password = settings.MYSQL_PASSWORD if password is None else password
        database = database or settings.MYSQL_DATABASE
        port = port or settings.MYSQL_PORT

        init_conn = pymysql.connect(
            host=host,
            user=user,
            password=password,
            port=port,
            connect_timeout=2,
        )
        init_conn.cursor().execute(f"CREATE DATABASE IF NOT EXISTS {database}")
        init_conn.close()

        self.conn = pymysql.connect(
            host=host,
            user=user,
            password=password,
            database=database,
            port=port,
            autocommit=True,
            connect_timeout=3,
        )
        self.dialect = "mysql"

    def cursor(self):
        return self.conn.cursor()

    def execute(self, query, params=None):
        cur = self.cursor()
        cur.execute(query, params)
        return cur

    def commit(self):
        pass

    def close(self):
        self.conn.close()

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        self.close()


class SQLiteCursorWrapper:
    """Translates simple %s parameterized MySQL/Postgres queries for local SQLite prototype mode."""

    def __init__(self, cursor: sqlite3.Cursor):
        self._cur = cursor

    @property
    def lastrowid(self):
        return self._cur.lastrowid

    @property
    def rowcount(self):
        return self._cur.rowcount

    def _adapt_query(self, query: str) -> str:
        adapted = query.replace("%s", "?")
        if "ON DUPLICATE KEY UPDATE" in adapted:
            adapted = re.sub(r"^\s*INSERT\s+INTO\b", "INSERT OR IGNORE INTO", adapted, flags=re.IGNORECASE)
            adapted = re.sub(r"\s+ON\s+DUPLICATE\s+KEY\s+UPDATE\s+.*$", "", adapted, flags=re.IGNORECASE | re.DOTALL)
        if re.search(r"ON\s+CONFLICT\s*\([^)]+\)\s*DO\s+NOTHING", adapted, flags=re.IGNORECASE):
            adapted = re.sub(r"^\s*INSERT\s+INTO\b", "INSERT OR IGNORE INTO", adapted, flags=re.IGNORECASE)
            adapted = re.sub(r"\s+ON\s+CONFLICT\s*\([^)]+\)\s*DO\s+NOTHING", "", adapted, flags=re.IGNORECASE)
        return adapted

    def execute(self, query, params=None):
        adapted = self._adapt_query(query)
        if params is None:
            self._cur.execute(adapted)
        else:
            self._cur.execute(adapted, params)
        return self

    def fetchone(self):
        return self._cur.fetchone()

    def fetchall(self):
        return self._cur.fetchall()

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        self._cur.close()


class SQLiteConnectionWrapper:
    def __init__(self, db_path: str = None):
        self.db_path = db_path or settings.SQLITE_DB_PATH
        self.conn = sqlite3.connect(self.db_path, check_same_thread=False)
        self.conn.isolation_level = None  # autocommit
        self.dialect = "sqlite"

    def cursor(self):
        return SQLiteCursorWrapper(self.conn.cursor())

    def execute(self, query, params=None):
        cur = self.cursor()
        cur.execute(query, params)
        return cur

    def commit(self):
        pass

    def close(self):
        self.conn.close()

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        self.close()


def get_db_dialect() -> str:
    if not getattr(settings, "USE_LOCAL_DB", False):
        return "postgres"
    if _active_local_dialect:
        return _active_local_dialect
    return "sqlite" if settings.LOCAL_DB_BACKEND == "sqlite" else "mysql"


def get_db_connection():
    global _mysql_fallback_logged, _active_local_dialect

    if getattr(settings, "USE_LOCAL_DB", False):
        backend = getattr(settings, "LOCAL_DB_BACKEND", "auto")
        if backend == "sqlite":
            _active_local_dialect = "sqlite"
            return SQLiteConnectionWrapper()
        if backend == "mysql":
            _active_local_dialect = "mysql"
            return MySQLConnectionWrapper()

        # auto: try MySQL first, fall back to SQLite local_database.db if unavailable
        try:
            conn = MySQLConnectionWrapper()
            _active_local_dialect = "mysql"
            return conn
        except Exception as e:
            if not _mysql_fallback_logged:
                print(f"⚠️ MySQL lokal tidak terhubung ({e}); beralih ke SQLite prototype DB: {settings.SQLITE_DB_PATH}")
                _mysql_fallback_logged = True
            _active_local_dialect = "sqlite"
            return SQLiteConnectionWrapper()

    url = settings.POSTGRES_URL
    if not url:
        raise ValueError("POSTGRES_URL is not configured while USE_LOCAL_DB=false.")
    if "sslmode=" not in url:
        url += ("&" if "?" in url else "?") + "sslmode=disable"

    def connect_and_setup():
        conn = Connection.connect(url, autocommit=True)
        conn.execute("SET lock_timeout = '3s';")
        return conn

    executor = concurrent.futures.ThreadPoolExecutor(max_workers=1)
    future = executor.submit(connect_and_setup)
    try:
        conn = future.result(timeout=5)
        executor.shutdown(wait=False)
        return conn
    except concurrent.futures.TimeoutError:
        executor.shutdown(wait=False, cancel_futures=True)
        raise TimeoutError("Database connection timed out (PgBouncer pool is full or IP blocked). Please restart your Aiven service.")


def setup_tables():
    print("DEBUG: Starting setup_tables...")
    try:
        print("DEBUG: Connecting to database...")
        with get_db_connection() as conn:
            dialect = getattr(conn, "dialect", "postgres")
            print(f"DEBUG: Connected to database ({dialect})!")
            with conn.cursor() as cur:
                if dialect == "sqlite":
                    serial_type = "INTEGER PRIMARY KEY AUTOINCREMENT"
                elif dialect == "mysql":
                    serial_type = "INT AUTO_INCREMENT PRIMARY KEY"
                else:
                    serial_type = "SERIAL PRIMARY KEY"

                print("DEBUG: Executing CREATE TABLE tenants...")
                cur.execute("""
                    CREATE TABLE IF NOT EXISTS tenants (
                        id VARCHAR(255) PRIMARY KEY,
                        name VARCHAR(255) NOT NULL,
                        api_key VARCHAR(255) UNIQUE NOT NULL,
                        plan_id VARCHAR(50) NOT NULL DEFAULT 'starter',
                        billing_cycle VARCHAR(20) NOT NULL DEFAULT 'monthly',
                        subscription_status VARCHAR(50) NOT NULL DEFAULT 'active',
                        plan_expires_at TIMESTAMP NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        is_active BOOLEAN DEFAULT TRUE
                    )
                """)
                for alter_stmt in [
                    "ALTER TABLE tenants ADD COLUMN plan_id VARCHAR(50) NOT NULL DEFAULT 'starter'",
                    "ALTER TABLE tenants ADD COLUMN billing_cycle VARCHAR(20) NOT NULL DEFAULT 'monthly'",
                    "ALTER TABLE tenants ADD COLUMN subscription_status VARCHAR(50) NOT NULL DEFAULT 'active'",
                    "ALTER TABLE tenants ADD COLUMN plan_expires_at TIMESTAMP NULL",
                ]:
                    try:
                        cur.execute(alter_stmt)
                    except Exception:
                        pass
                cur.execute(f"""
                    CREATE TABLE IF NOT EXISTS usage_logs (
                        id {serial_type},
                        tenant_id VARCHAR(255) REFERENCES tenants(id),
                        username VARCHAR(255),
                        query_text TEXT NOT NULL,
                        answer TEXT,
                        sources TEXT,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )
                """)
                try:
                    cur.execute("ALTER TABLE usage_logs ADD COLUMN username VARCHAR(255)")
                except Exception:
                    pass
                try:
                    cur.execute("ALTER TABLE usage_logs ADD COLUMN answer TEXT")
                    cur.execute("ALTER TABLE usage_logs ADD COLUMN sources TEXT")
                except Exception:
                    pass

                cur.execute(f"""
                    CREATE TABLE IF NOT EXISTS chat_threads (
                        thread_id VARCHAR(255) PRIMARY KEY,
                        tenant_id VARCHAR(255) REFERENCES tenants(id),
                        username VARCHAR(255),
                        title VARCHAR(255) NOT NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )
                """)

                cur.execute(f"""
                    CREATE TABLE IF NOT EXISTS tenant_files (
                        id {serial_type},
                        tenant_id VARCHAR(255) REFERENCES tenants(id),
                        filename VARCHAR(255) NOT NULL,
                        file_path VARCHAR(512) NOT NULL,
                        uploaded_by VARCHAR(255),
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )
                """)
                cur.execute(f"""
                    CREATE TABLE IF NOT EXISTS users (
                        id {serial_type},
                        username VARCHAR(255) UNIQUE NOT NULL,
                        password_hash VARCHAR(255) NOT NULL,
                        tenant_id VARCHAR(255) REFERENCES tenants(id),
                        role VARCHAR(50) NOT NULL,
                        status VARCHAR(50) NOT NULL DEFAULT 'pending',
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )
                """)
                try:
                    cur.execute("ALTER TABLE users ADD COLUMN status VARCHAR(50) NOT NULL DEFAULT 'pending'")
                except Exception:
                    pass

                cur.execute("""
                    CREATE TABLE IF NOT EXISTS transactions (
                        invoice_id VARCHAR(255) PRIMARY KEY,
                        tenant_id VARCHAR(255),
                        company_name VARCHAR(255),
                        email VARCHAR(255),
                        plan_id VARCHAR(50) NOT NULL,
                        plan_name VARCHAR(100) NOT NULL,
                        billing_cycle VARCHAR(20) NOT NULL,
                        amount INT NOT NULL,
                        payment_method VARCHAR(100) NOT NULL,
                        status VARCHAR(50) NOT NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )
                """)

                cur.execute("""
                    CREATE TABLE IF NOT EXISTS password_resets (
                        username VARCHAR(255) PRIMARY KEY,
                        reset_code VARCHAR(32) NOT NULL,
                        expires_at TIMESTAMP NOT NULL
                    )
                """)

                # Master tenant & super_admin seed
                cur.execute("SELECT id FROM tenants WHERE id = 'master'")
                if not cur.fetchone():
                    cur.execute(
                        "INSERT INTO tenants (id, name, api_key, plan_id) VALUES (%s, %s, %s, %s)",
                        ("master", "Master System", f"sk-rag-{uuid.uuid4().hex}", "enterprise")
                    )
                else:
                    cur.execute("UPDATE tenants SET plan_id = 'enterprise' WHERE id = 'master'")

                cur.execute("SELECT id FROM users WHERE username = 'badsfarmil'")
                if not cur.fetchone():
                    super_pwd = get_password_hash("badsfarmil232615")
                    cur.execute(
                        "INSERT INTO users (username, password_hash, tenant_id, role, status) VALUES (%s, %s, %s, %s, %s)",
                        ("badsfarmil", super_pwd, "master", "super_admin", "approved")
                    )

                # Demo tenant & accounts seed
                cur.execute("SELECT id FROM tenants WHERE id = 'demo_company'")
                if not cur.fetchone():
                    cur.execute(
                        "INSERT INTO tenants (id, name, api_key, plan_id) VALUES (%s, %s, %s, %s)",
                        ("demo_company", "Enterprise Demo", f"sk-rag-{uuid.uuid4().hex}", "business")
                    )

                cur.execute("SELECT id FROM users WHERE username = 'admin_tenant_satu'")
                if not cur.fetchone():
                    admin_pwd = get_password_hash("password")
                    cur.execute(
                        "INSERT INTO users (username, password_hash, tenant_id, role, status) VALUES (%s, %s, %s, %s, %s)",
                        ("admin_tenant_satu", admin_pwd, "demo_company", "tenant_admin", "approved")
                    )

                cur.execute("SELECT id FROM users WHERE username = 'demo@enterprise.com'")
                if not cur.fetchone():
                    user_pwd = get_password_hash("demo")
                    cur.execute(
                        "INSERT INTO users (username, password_hash, tenant_id, role, status) VALUES (%s, %s, %s, %s, %s)",
                        ("demo@enterprise.com", user_pwd, "demo_company", "regular_user", "approved")
                    )

                cur.execute("SELECT id FROM users WHERE username = 'user_dummie_2'")
                if not cur.fetchone():
                    user_pwd = get_password_hash("password")
                    cur.execute(
                        "INSERT INTO users (username, password_hash, tenant_id, role, status) VALUES (%s, %s, %s, %s, %s)",
                        ("user_dummie_2", user_pwd, "demo_company", "regular_user", "approved")
                    )

        logfire.info("✅ Client Management tables verified/created successfully.")
    except Exception as e:
        print(f"❌ Failed to setup client tables: {e}")


def create_tenant(tenant_id: str, name: str) -> str:
    """Creates a new tenant and returns their API Key."""
    api_key = f"sk-rag-{uuid.uuid4().hex}"
    try:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "INSERT INTO tenants (id, name, api_key) VALUES (%s, %s, %s)",
                    (tenant_id, name, api_key)
                )
        logfire.info(f"🎉 Tenant '{name}' created with ID: {tenant_id}")
        return api_key
    except Exception as e:
        print(f"❌ Failed to create tenant: {e}")
        return None


def validate_api_key(api_key: str) -> str:
    """Returns the tenant_id if valid, otherwise None."""
    try:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT id FROM tenants WHERE api_key = %s AND is_active = TRUE", (api_key,))
                result = cur.fetchone()
                if result:
                    return result[0]
        return None
    except Exception as e:
        print(f"❌ API Key validation error: {e}")
        return None


def log_usage(tenant_id: str, username: str, query_text: str, answer: str = "", sources: str = "[]"):
    """Logs a successful query for billing and monitoring purposes."""
    try:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                dummy_api_key = f"sk-rag-{uuid.uuid4().hex}"
                is_local = getattr(settings, "USE_LOCAL_DB", False)
                conflict_clause = "ON DUPLICATE KEY UPDATE id=id" if is_local else "ON CONFLICT (id) DO NOTHING"

                cur.execute(
                    f"INSERT INTO tenants (id, name, api_key) VALUES (%s, %s, %s) {conflict_clause}",
                    (tenant_id, tenant_id, dummy_api_key)
                )
                cur.execute(
                    "INSERT INTO usage_logs (tenant_id, username, query_text, answer, sources) VALUES (%s, %s, %s, %s, %s)",
                    (tenant_id, username, query_text, answer, sources)
                )
    except Exception as e:
        print(f"❌ Failed to log usage: {e}")


def create_chat_thread(thread_id: str, tenant_id: str, username: str, title: str):
    try:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                is_local = getattr(settings, "USE_LOCAL_DB", False)
                conflict_clause = "ON DUPLICATE KEY UPDATE title=title" if is_local else "ON CONFLICT (thread_id) DO NOTHING"
                cur.execute(
                    f"INSERT INTO chat_threads (thread_id, tenant_id, username, title) VALUES (%s, %s, %s, %s) {conflict_clause}",
                    (thread_id, tenant_id, username, title)
                )
    except Exception as e:
        print(f"❌ Failed to create chat thread: {e}")


def rename_chat_thread(thread_id: str, username: str, new_title: str) -> bool:
    try:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "UPDATE chat_threads SET title = %s WHERE thread_id = %s AND username = %s",
                    (new_title, thread_id, username)
                )
                return cur.rowcount > 0
    except Exception as e:
        print(f"❌ Failed to rename chat thread: {e}")
        return False
