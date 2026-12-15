import os
from dotenv import load_dotenv

load_dotenv()

class Settings:

    # Embedding / LLM API Keys
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
    OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
    OPENAI_MODEL = "gpt-4o"
    OPENAI_MODEL_FAST = "gpt-4o-mini"

    # LLM
    GROQ_API_KEY = os.getenv("GROQ_API_KEY")
    GROQ_FALLBACK_API_KEY = os.getenv("GROQ_FALLBACK_API_KEY")
    GROQ_MODEL = "llama-3.3-70b-versatile"
    GROQ_MODEL_FAST = "llama-3.1-8b-instant"
    GROQ_GUARD_MODEL = "meta-llama/llama-prompt-guard-2-86m"
    
    # Vector Database
    QDRANT_API_KEY = os.getenv("QDRANT_API_KEY")
    QDRANT_CLUSTER_ENDPOINT = os.getenv("QDRANT_CLUSTER_ENDPOINT")
    QDRANT_COLLECTION = "enterprise_rag"
    QDRANT_COLLECTION_CACHE_NAME = "agent_cache"

    # Relational Database
    POSTGRES_URL = os.getenv("POSTGRES_URL")
    USE_LOCAL_DB = os.getenv("USE_LOCAL_DB", "true").lower() == "true"
    LOCAL_DB_BACKEND = os.getenv("LOCAL_DB_BACKEND", "auto").lower()  # auto | mysql | sqlite
    SQLITE_DB_PATH = os.getenv("SQLITE_DB_PATH", "local_database.db")

    MYSQL_HOST = os.getenv("MYSQL_HOST", "localhost")
    MYSQL_PORT = int(os.getenv("MYSQL_PORT", "3307"))
    MYSQL_USER = os.getenv("MYSQL_USER", "root")
    MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD", "123")
    MYSQL_DATABASE = os.getenv("MYSQL_DATABASE", "enterprise_rag")

    # Prototype Mode (auto-active if LLM/Vector keys are missing)
    PROTOTYPE_MODE = os.getenv("PROTOTYPE_MODE", "auto").lower()
    
    RESEND_API_KEY = os.getenv("RESEND_API_KEY")

    @property
    def is_prototype_mode(self) -> bool:
        if self.PROTOTYPE_MODE == "true":
            return True
        if self.PROTOTYPE_MODE == "false":
            return False
        return not (self.GROQ_API_KEY and self.OPENAI_API_KEY and self.QDRANT_CLUSTER_ENDPOINT)

settings = Settings()
