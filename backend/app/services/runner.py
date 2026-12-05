"""Shared helper: call the LLM for a user and turn errors into HTTP errors."""
from fastapi import HTTPException

from app.services.llm import LLMError, generate


async def run_ai(user: dict, system: str, prompt: str, *, thinking: bool = False,
                 temperature: float = 0.4) -> dict:
    model = (user.get("prefs") or {}).get("model") or None
    try:
        return await generate(system, prompt, thinking=thinking, model=model,
                              temperature=temperature)
    except LLMError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
