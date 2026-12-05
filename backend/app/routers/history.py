import difflib

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel

from app.core.database import activities
from app.core.deps import get_current_user
from app.core.utils import serialize, to_object_id

router = APIRouter(prefix="/api/history", tags=["history"])

LIST_FIELDS = {"output": 0, "input": 0, "code": 0}


@router.get("")
async def list_history(module: str | None = None, limit: int = Query(20, le=100),
                       skip: int = Query(0, ge=0), user: dict = Depends(get_current_user)):
    q = {"user_id": user["id"]}
    if module:
        q["module"] = module
    cursor = activities.find(q, LIST_FIELDS).sort("created_at", -1).skip(skip).limit(limit)
    items = [serialize(d) async for d in cursor]
    return {"items": items, "total": await activities.count_documents(q)}


@router.get("/thread/{thread_id}")
async def thread(thread_id: str, user: dict = Depends(get_current_user)):
    cursor = activities.find({"user_id": user["id"], "thread_id": thread_id}).sort("created_at", 1)
    versions = []
    async for d in cursor:
        d = serialize(d)
        versions.append({"id": d["id"], "action": d["action"], "title": d["title"],
                         "code": d.get("code") or "", "created_at": d["created_at"],
                         "metrics": d.get("metrics", {})})
    # first version = the original input code of the thread
    if versions:
        first = await activities.find_one({"_id": to_object_id(versions[0]["id"])})
        original = (first.get("input") or {}).get("code", "")
        if original and original != versions[0]["code"]:
            versions.insert(0, {"id": versions[0]["id"] + ":original", "action": "original",
                                "title": "Original code", "code": original,
                                "created_at": versions[0]["created_at"], "metrics": {}})
    return {"thread_id": thread_id, "versions": versions}


class CompareIn(BaseModel):
    old: str
    new: str


@router.post("/compare")
async def compare(body: CompareIn, user: dict = Depends(get_current_user)):
    old, new = body.old.splitlines(), body.new.splitlines()
    lines = []
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, old, new).get_opcodes():
        if tag == "equal":
            lines += [{"type": "same", "text": t} for t in old[i1:i2]]
        else:
            lines += [{"type": "removed", "text": t} for t in old[i1:i2]]
            lines += [{"type": "added", "text": t} for t in new[j1:j2]]
    ratio = difflib.SequenceMatcher(None, body.old, body.new).ratio()
    return {"lines": lines, "similarity": round(ratio * 100, 1)}


@router.get("/{activity_id}")
async def get_item(activity_id: str, user: dict = Depends(get_current_user)):
    doc = await activities.find_one({"_id": to_object_id(activity_id), "user_id": user["id"]})
    if not doc:
        raise HTTPException(404, "Not found")
    return serialize(doc)


@router.delete("/{activity_id}")
async def delete_item(activity_id: str, user: dict = Depends(get_current_user)):
    res = await activities.delete_one({"_id": to_object_id(activity_id), "user_id": user["id"]})
    if not res.deleted_count:
        raise HTTPException(404, "Not found")
    return {"deleted": True}
