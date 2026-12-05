"""LLM access through an OpenAI-compatible API.

Default: local Ollama (free, runs offline). Optional: Groq free tier.
"""
import json
import logging
import re
import time

import httpx
from openai import APIConnectionError, APIError, APITimeoutError, AsyncOpenAI

from app.core.config import settings

log = logging.getLogger(__name__)

THINK_RE = re.compile(r"<think>(.*?)</think>", re.S)


class LLMError(Exception):
    pass


def _client() -> AsyncOpenAI:
    if settings.llm_provider == "groq":
        if not settings.groq_api_key:
            raise LLMError("GROQ_API_KEY is missing in backend/.env")
        return AsyncOpenAI(api_key=settings.groq_api_key,
                           base_url="https://api.groq.com/openai/v1",
                           timeout=settings.llm_timeout, max_retries=1)
    # No automatic retries for the local model: one slow request would otherwise run up
    # to three times and block every other request queued behind it in Ollama.
    return AsyncOpenAI(api_key="ollama", base_url=settings.ollama_base_url,
                       timeout=settings.llm_timeout, max_retries=0)


def _split_thinking(message) -> tuple[str, str]:
    content = message.content or ""
    extra = getattr(message, "model_extra", None) or {}
    thinking = extra.get("reasoning") or extra.get("reasoning_content") or ""
    found = THINK_RE.findall(content)
    if found:
        thinking = (thinking + "\n".join(found)).strip()
        content = THINK_RE.sub("", content)
    return content.strip(), thinking.strip()


def _parse_json(text: str) -> dict:
    text = text.strip()
    if text.startswith("```"):
        text = re.sub(r"^```[a-zA-Z]*\n?|```$", "", text).strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        start, end = text.find("{"), text.rfind("}")
        if start != -1 and end > start:
            return json.loads(text[start:end + 1])
        raise


async def generate(system: str, user: str, *, json_mode: bool = True, thinking: bool = False,
                   model: str | None = None, temperature: float = 0.4) -> dict:
    """Run one prompt. Returns {"data", "thinking", "model", "duration_ms"}."""
    model_name = model or settings.default_model
    if settings.llm_provider == "ollama" and "qwen3" in model_name and not thinking:
        user = user + "\n\n/no_think"  # Qwen3 soft switch: skip reasoning for speed
    if thinking:
        system += "\nThink step by step before answering."

    params = {
        "model": model_name,
        "temperature": temperature,
        # A cap on the answer length: in JSON mode a small model can otherwise keep
        # writing blank lines until the timeout.
        "max_tokens": settings.llm_max_tokens,
        "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
    }
    if json_mode:
        params["response_format"] = {"type": "json_object"}

    client = _client()
    started = time.perf_counter()
    last_err: Exception | None = None
    for _ in range(2):  # one retry if the model returns broken JSON
        try:
            resp = await client.chat.completions.create(**params)
        except APITimeoutError as exc:
            raise LLMError(
                f"The AI model took longer than {settings.llm_timeout}s. Try a shorter input "
                "or a smaller model."
            ) from exc
        except APIConnectionError as exc:
            raise LLMError(
                "Cannot reach the AI model. Is Ollama running? (start it with: ollama serve)"
            ) from exc
        except APIError as exc:
            raise LLMError(f"AI model error: {exc.message}") from exc

        content, thought = _split_thinking(resp.choices[0].message)
        try:
            data = _parse_json(content) if json_mode else {"text": content}
        except (json.JSONDecodeError, ValueError) as exc:
            last_err = exc
            log.warning("Model returned invalid JSON, retrying")
            continue
        return {
            "data": data,
            "thinking": thought,
            "model": model_name,
            "duration_ms": int((time.perf_counter() - started) * 1000),
        }
    raise LLMError(f"The AI model returned an invalid response: {last_err}")


async def list_models() -> list[str]:
    if settings.llm_provider == "groq":
        return [settings.groq_model]
    base = settings.ollama_base_url.rstrip("/").removesuffix("/v1")
    try:
        async with httpx.AsyncClient(timeout=5) as c:
            r = await c.get(f"{base}/api/tags")
            r.raise_for_status()
            return [m["name"] for m in r.json().get("models", [])]
    except Exception:
        return []
