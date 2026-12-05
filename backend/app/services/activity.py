from datetime import UTC, datetime

from app.core.database import activities


async def log_activity(user_id: str, module: str, action: str, title: str, *,
                       input: dict, output: dict, metrics: dict | None = None,
                       thread_id: str | None = None, code: str | None = None,
                       model: str = "", duration_ms: int = 0) -> str:
    doc = {
        "user_id": user_id,
        "module": module,
        "action": action,
        "title": title[:120],
        "input": input,
        "output": output,
        "metrics": metrics or {},
        "thread_id": thread_id,
        "code": code,
        "model": model,
        "duration_ms": duration_ms,
        "created_at": datetime.now(UTC),
    }
    res = await activities.insert_one(doc)
    return str(res.inserted_id)
