import json
import os
import re
import logfire
from qdrant_client import QdrantClient
from qdrant_client.http import models
from app.config import settings
from app.services.retrieval.embedding import embed_query

_client = None


def get_qdrant_client():
    global _client
    if _client is not None:
        return _client
    if not settings.QDRANT_CLUSTER_ENDPOINT:
        return None
    _client = QdrantClient(
        url=settings.QDRANT_CLUSTER_ENDPOINT,
        api_key=settings.QDRANT_API_KEY,
    )
    return _client


# Backward-compatible attribute for modules importing `client`
client = get_qdrant_client()


def get_collection_name(tenant_id: str) -> str:
    """Mengembalikan nama collection berdasarkan tenant_id. Jika default, gunakan nama lama."""
    if not tenant_id or tenant_id == "default":
        return settings.QDRANT_COLLECTION
    return f"{tenant_id}_knowledge"


def _search_local_processed_data(query: str, limit: int = 8, tenant_id: str = "default"):
    """Prototype fallback: keyword search over local JSON files in processed_data/."""
    tokens = [t for t in re.findall(r"[a-z0-9]{2,}", query.lower()) if t not in {"yang", "dan", "atau", "apa", "apaan", "bagaimana", "tentang", "the", "and", "for", "with"}]
    candidate_dirs = []

    tenant_dir = os.path.join("processed_data", tenant_id) if tenant_id else ""
    if tenant_dir and os.path.isdir(tenant_dir):
        candidate_dirs.append(tenant_dir)
    # Also allow demo_company to fall back to curated true docs if no tenant-specific folder exists
    if not candidate_dirs and os.path.isdir(os.path.join("processed_data", "true")):
        candidate_dirs.append(os.path.join("processed_data", "true"))

    scored = []
    for base in candidate_dirs:
        for root, _, files in os.walk(base):
            for fname in files:
                if not fname.endswith(".json"):
                    continue
                fpath = os.path.join(root, fname)
                try:
                    with open(fpath, "r", encoding="utf-8") as f:
                        data = json.load(f)
                    source = data.get("filename", fname.replace(".json", ""))
                    for chunk in data.get("chunks", []):
                        lower_chunk = chunk.lower()
                        hits = sum(1 for tok in tokens if tok in lower_chunk)
                        score = hits / max(len(tokens), 1) if tokens else 0.1
                        if hits > 0 or not tokens:
                            scored.append({"content": chunk, "source": source, "score": score})
                except Exception:
                    continue

    scored.sort(key=lambda x: x["score"], reverse=True)
    if not scored:
        # Return first available chunks if nothing matched tokens directly so demo still has context
        for base in candidate_dirs:
            for root, _, files in os.walk(base):
                for fname in files:
                    if not fname.endswith(".json"):
                        continue
                    try:
                        with open(os.path.join(root, fname), "r", encoding="utf-8") as f:
                            data = json.load(f)
                        for chunk in data.get("chunks", [])[:2]:
                            scored.append({
                                "content": chunk,
                                "source": data.get("filename", fname),
                                "score": 0.1,
                            })
                    except Exception:
                        continue
                    if len(scored) >= limit:
                        break
    return scored[:limit]


def search_enterprise_knowledge(query: str, limit: int = 8, tenant_id: str = "default"):
    """
    Performs a high-precision search in the enterprise knowledge base.
    Uses Qdrant when configured, or local processed_data fallback in prototype mode.
    """
    qdrant = get_qdrant_client()
    if qdrant is None or not settings.OPENAI_API_KEY:
        logfire.info("🧪 [Prototype Mode] Searching local processed_data JSON knowledge base.")
        return _search_local_processed_data(query, limit=limit, tenant_id=tenant_id)

    try:
        query_vector = embed_query(query)
        target_collection = get_collection_name(tenant_id)

        response = qdrant.query_points(
            collection_name=target_collection,
            query=query_vector,
            limit=limit,
            with_payload=True,
        )

        results = []
        for res in response.points:
            results.append({
                "content": res.payload.get("text", ""),
                "source": res.payload.get("source", "Unknown"),
                "score": res.score,
            })

        return results
    except Exception as e:
        logfire.error(f"❌ Qdrant Search Failed: {e}")
        return _search_local_processed_data(query, limit=limit, tenant_id=tenant_id)
