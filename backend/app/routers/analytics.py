from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, Query

from app.core.database import activities
from app.core.deps import get_current_user

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/summary")
async def summary(days: int = Query(7, ge=1, le=90), user: dict = Depends(get_current_user)):
    uid = user["id"]
    now = datetime.now(UTC)
    start = (now - timedelta(days=days - 1)).replace(hour=0, minute=0, second=0, microsecond=0)
    q = {"user_id": uid, "created_at": {"$gte": start}}

    total = await activities.count_documents(q)
    by_module = {d["_id"]: d["count"] async for d in await activities.aggregate([
        {"$match": q}, {"$group": {"_id": "$module", "count": {"$sum": 1}}}])}

    per_day_raw = {d["_id"]: d["count"] async for d in await activities.aggregate([
        {"$match": q},
        {"$group": {"_id": {"$dateToString": {"format": "%Y-%m-%d", "date": "$created_at"}},
                    "count": {"$sum": 1}}}])}
    per_day = []
    for i in range(days):
        day = start + timedelta(days=i)
        key = day.strftime("%Y-%m-%d")
        per_day.append({"date": key, "label": day.strftime("%a" if days <= 7 else "%d %b"),
                        "count": per_day_raw.get(key, 0)})

    async def avg(metric: str) -> float | None:
        rows = [d async for d in await activities.aggregate([
            {"$match": {**q, f"metrics.{metric}": {"$exists": True}}},
            {"$group": {"_id": None, "avg": {"$avg": f"$metrics.{metric}"}}}])]
        return round(rows[0]["avg"], 1) if rows else None

    quality_trend = [
        {"date": d["created_at"].isoformat(), "score": d["metrics"]["quality_score"]}
        async for d in activities.find(
            {"user_id": uid, "metrics.quality_score": {"$exists": True}},
            {"created_at": 1, "metrics": 1}).sort("created_at", -1).limit(10)
    ][::-1]

    avg_ms = [d async for d in await activities.aggregate([
        {"$match": q}, {"$group": {"_id": None, "avg": {"$avg": "$duration_ms"}}}])]

    return {
        "days": days,
        "total_requests": total,
        "code_quality_avg": await avg("quality_score"),
        "email_success_avg": await avg("success_score"),
        "content_generated": by_module.get("content", 0) + by_module.get("email", 0),
        "by_module": by_module,
        "per_day": per_day,
        "quality_trend": quality_trend,
        "avg_response_sec": (round(avg_ms[0]["avg"] / 1000, 1)
                             if avg_ms and avg_ms[0]["avg"] else None),
        "all_time_requests": await activities.count_documents({"user_id": uid}),
    }
