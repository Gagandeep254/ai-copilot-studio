import io
import re
import zipfile

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from app.core.database import activities
from app.core.deps import get_current_user
from app.core.utils import to_object_id
from app.services.activity import log_activity
from app.services.runner import run_ai

router = APIRouter(prefix="/api/projects", tags=["projects"])

SYSTEM = "You are a senior full-stack architect who scaffolds clean starter projects. Reply ONLY with valid JSON."


class ProjectIn(BaseModel):
    idea: str = Field(min_length=3, max_length=1000)
    stack: str = Field(default="React + Vite", max_length=200)
    level: str = "beginner"
    thinking: bool = False


@router.post("/generate")
async def generate(body: ProjectIn, user: dict = Depends(get_current_user)):
    prompt = f"""Create a starter project.
Idea: {body.idea}
Tech stack: {body.stack}
Developer level: {body.level}

Include 4 to 6 of the most important files with real, working code (not placeholders).
Return JSON exactly like:
{{"project_name": "<kebab-case-name>", "description": "<one paragraph>",
 "tech_stack": ["<tech>"],
 "folder_structure": "<tree drawn with ├── and └──>",
 "files": [{{"path": "<relative/path.ext>", "content": "<file content>"}}],
 "steps": ["<setup / build step>"]}}"""
    res = await run_ai(user, SYSTEM, prompt, thinking=body.thinking, temperature=0.3)
    data = res["data"]
    data["files"] = [f for f in data.get("files", []) if isinstance(f, dict) and f.get("path")]
    aid = await log_activity(user["id"], "projects", "generate",
                             f"Project: {data.get('project_name') or body.idea[:60]}",
                             input=body.model_dump(), output=data,
                             metrics={"files": len(data["files"])},
                             model=res["model"], duration_ms=res["duration_ms"])
    return {**res, "activity_id": aid}


def _safe_path(path: str) -> str:
    parts = [p for p in re.split(r"[\\/]+", path) if p not in ("", ".", "..")]
    return "/".join(parts) or "file.txt"


@router.get("/{activity_id}/download")
async def download(activity_id: str, user: dict = Depends(get_current_user)):
    doc = await activities.find_one({"_id": to_object_id(activity_id), "user_id": user["id"],
                                     "module": "projects"})
    if not doc:
        raise HTTPException(404, "Project not found")
    out = doc["output"]
    name = re.sub(r"[^a-zA-Z0-9_-]", "-", out.get("project_name") or "project")
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for f in out.get("files", []):
            z.writestr(f"{name}/{_safe_path(f['path'])}", f.get("content", ""))
        readme = f"# {name}\n\n{out.get('description', '')}\n\n## Folder structure\n```\n" \
                 f"{out.get('folder_structure', '')}\n```\n\n## Steps\n" + \
                 "\n".join(f"{i}. {s}" for i, s in enumerate(out.get("steps", []), 1))
        if not any(_safe_path(f["path"]).lower() == "readme.md" for f in out.get("files", [])):
            z.writestr(f"{name}/README.md", readme)
    buf.seek(0)
    return StreamingResponse(buf, media_type="application/zip",
                             headers={"Content-Disposition": f'attachment; filename="{name}.zip"'})
