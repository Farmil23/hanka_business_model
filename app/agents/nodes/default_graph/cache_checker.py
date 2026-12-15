from app.agents.state import AgentState
from app.config import settings
import logfire
import time
from app.services.retrieval.qdrant_service import get_qdrant_client
from app.services.retrieval.embedding import embed_query

# Simple in-memory semantic-like cache for prototype mode when Qdrant/OpenAI are not configured
_PROTOTYPE_CACHE: dict[tuple[str, str], str] = {}


def get_cache_name(tenant_id: str) -> str:
    """Mengembalikan nama collection cache berdasarkan tenant_id. Jika default, gunakan nama lama."""
    if not tenant_id or tenant_id == "default":
        return settings.QDRANT_COLLECTION_CACHE_NAME
    return f"{tenant_id}_cache"


def set_prototype_cache(tenant_id: str, query: str, answer: str):
    key = (tenant_id or "default", " ".join(query.lower().split()))
    _PROTOTYPE_CACHE[key] = answer


def cache_node(state: AgentState):
    """
    Memeriksa apakah query pernah dijawab (Semantic Cache via Qdrant atau Prototype in-memory cache).
    """
    start_time = time.time()
    search_query = state["contextualized_query"] or state.get("current_query", "")
    tenant_id = state.get("tenant_id", "default")

    logfire.info(f"Memeriksa query (Cache hit or miss) untuk tenant: {tenant_id}")

    qdrant = get_qdrant_client()
    if qdrant is None or not settings.OPENAI_API_KEY:
        key = (tenant_id or "default", " ".join(search_query.lower().split()))
        cached_answer = _PROTOTYPE_CACHE.get(key)
        if cached_answer:
            logfire.info("🧪 [Prototype Cache Hit] Mengeluarkan jawaban dari local cache")
            return {
                "final_answer": cached_answer,
                "cache_hit": True,
                "messages": [{"role": "assistant", "content": cached_answer}],
            }
        return {"cache_hit": False}

    query_vector = embed_query(search_query)
    target_cache = get_cache_name(tenant_id)

    logfire.info("Embed query")
    try:
        search_result = qdrant.query_points(
            collection_name=target_cache,
            query=query_vector,
            limit=1,
        )

        if search_result.points:
            logfire.info(f"Top cache score: {search_result.points[0].score}")
            if search_result.points[0].score > 0.98:
                cached_answer = search_result.points[0].payload.get("answer")

                logfire.info("Cache Hit, mengeluarkan jawaban dari cache")
                logfire.info(f"⏱️ [Cache Checker] Execution Time: {time.time() - start_time:.2f} seconds")
                return {
                    "final_answer": cached_answer,
                    "cache_hit": True,
                    "messages": [{"role": "assistant", "content": cached_answer}],
                }
    except Exception as e:
        logfire.error(f"Gagal memeriksa cache Qdrant (Non-fatal, continuing to RAG): {e}")

    logfire.info("Cache miss, lanjutkan ke node berikutnya")
    logfire.info(f"⏱️ [Cache Checker] Execution Time: {time.time() - start_time:.2f} seconds")
    return {"cache_hit": False}
