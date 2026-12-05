from fastapi import APIRouter

from app.core.config import settings
from app.core.database import ping_db
from app.services.llm import list_models

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health")
async def health():
    models = await list_models()
    return {
        "status": "ok",
        "mongodb": "connected" if await ping_db() else "not connected",
        "provider": settings.llm_provider,
        "model": settings.default_model,
        "ai_ready": settings.default_model in models if settings.llm_provider == "ollama"
        else bool(settings.groq_api_key),
    }
