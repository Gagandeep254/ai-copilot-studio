import logging

from pymongo import ASCENDING, DESCENDING, AsyncMongoClient

from app.core.config import settings

log = logging.getLogger(__name__)

client: AsyncMongoClient = AsyncMongoClient(
    settings.mongo_uri, tz_aware=True, serverSelectionTimeoutMS=3000
)
db = client[settings.mongo_db]
users = db["users"]
activities = db["activities"]


async def ping_db() -> bool:
    try:
        await client.admin.command("ping")
        return True
    except Exception:
        return False


async def init_indexes() -> None:
    try:
        await users.create_index("email", unique=True)
        await activities.create_index([("user_id", ASCENDING), ("created_at", DESCENDING)])
        await activities.create_index("thread_id")
    except Exception as exc:  # DB down at startup should not crash the API
        log.warning("Could not create MongoDB indexes: %s", exc)
