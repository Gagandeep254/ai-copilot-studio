from bson import ObjectId
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.core.config import settings as cfg
from app.core.database import users
from app.core.deps import get_current_user
from app.services.llm import list_models

router = APIRouter(prefix="/api/settings", tags=["settings"])


class SettingsIn(BaseModel):
    name: str = Field(min_length=2, max_length=60)
    role: str = Field(default="Developer", max_length=40)
    model: str = ""
    thinking: bool = False
    tone: str = "professional"


@router.get("")
async def get_settings(user: dict = Depends(get_current_user)):
    return {"name": user["name"], "role": user.get("role", "Developer"),
            **{"model": "", "thinking": False, "tone": "professional"},
            **(user.get("prefs") or {}),
            "provider": cfg.llm_provider, "default_model": cfg.default_model,
            "available_models": await list_models()}


@router.put("")
async def save_settings(body: SettingsIn, user: dict = Depends(get_current_user)):
    await users.update_one({"_id": ObjectId(user["id"])}, {"$set": {
        "name": body.name.strip(), "role": body.role,
        "prefs": {"model": body.model, "thinking": body.thinking, "tone": body.tone}}})
    return {"saved": True}
