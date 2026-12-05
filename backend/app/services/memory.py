"""Long-term memory in ChromaDB (local vector DB) for personalised content."""
import asyncio
import logging
import uuid

from app.core.config import settings

log = logging.getLogger(__name__)
_collection = None


def _get_collection():
    global _collection
    if _collection is None:
        import chromadb

        client = chromadb.PersistentClient(path=settings.chroma_path)
        _collection = client.get_or_create_collection("user_memory")
    return _collection


def _remember(user_id: str, module: str, text: str) -> None:
    _get_collection().add(
        ids=[str(uuid.uuid4())],
        documents=[text[:4000]],
        metadatas=[{"user_id": user_id, "module": module}],
    )


def _recall(user_id: str, module: str, query: str, k: int) -> list[str]:
    col = _get_collection()
    where = {"$and": [{"user_id": user_id}, {"module": module}]}
    if not col.get(where=where, limit=1)["ids"]:
        return []
    res = col.query(query_texts=[query], n_results=k, where=where)
    return res["documents"][0] if res["documents"] else []


async def remember(user_id: str, module: str, text: str) -> None:
    try:
        await asyncio.to_thread(_remember, user_id, module, text)
    except Exception as exc:  # memory is a bonus feature, never break a request
        log.warning("Memory save failed: %s", exc)


async def recall(user_id: str, module: str, query: str, k: int = 2) -> list[str]:
    try:
        return await asyncio.to_thread(_recall, user_id, module, query, k)
    except Exception as exc:
        log.warning("Memory recall failed: %s", exc)
        return []
