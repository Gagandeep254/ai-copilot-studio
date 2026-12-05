import uuid
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.core.deps import get_current_user
from app.services.activity import log_activity
from app.services.runner import run_ai

router = APIRouter(prefix="/api/coding", tags=["coding"])

SYSTEM = "You are a senior software engineer and code reviewer. Reply ONLY with valid JSON."

PROMPTS = {
    "analyze": """Review the {language} code below. Find real bugs and quality problems.
Check carefully: edge cases (empty input, zero, None), off-by-one errors, wrong operators, infinite loops, type errors, error handling, naming and readability.
Score honestly: 9-10 only for clean, bug-free code.
Return JSON exactly like:
{{"quality_score": <number 0-10>, "summary": "<2 sentence overview>",
 "bugs": [{{"line": <int or null>, "severity": "low|medium|high", "issue": "<what is wrong>", "suggestion": "<how to fix>"}}],
 "improvements": ["<improvement>"]}}""",
    "fix": """Fix every bug in the {language} code below and improve its quality, keeping the same behaviour and language.
Return JSON exactly like:
{{"fixed_code": "<the complete corrected code>", "changes": ["<what you changed>"], "explanation": "<short explanation>"}}""",
    "tests": """Write unit tests for the {language} code below, covering normal cases, edge cases and errors.
Return JSON exactly like:
{{"framework": "<test framework>", "test_code": "<complete test file>", "cases": ["<what each test checks>"]}}""",
    "explain": """Explain the {language} code below to a junior developer.
Return JSON exactly like:
{{"explanation": "<what the code does>", "approach": "<how it works step by step>", "complexity": "<time and space complexity>"}}""",
}


class CodeIn(BaseModel):
    code: str = Field(min_length=1, max_length=20000)
    language: str = "python"
    mode: Literal["analyze", "fix", "tests", "explain"] = "analyze"
    thinking: bool = False
    thread_id: str | None = None


@router.post("/run")
async def run(body: CodeIn, user: dict = Depends(get_current_user)):
    prompt = PROMPTS[body.mode].format(language=body.language)
    prompt += f"\n\nCODE:\n```{body.language}\n{body.code}\n```"
    res = await run_ai(user, SYSTEM, prompt, thinking=body.thinking, temperature=0.2)
    data = res["data"]

    metrics = {}
    result_code = body.code
    if body.mode == "analyze":
        try:
            score = round(max(0.0, min(10.0, float(data.get("quality_score", 0)))), 1)
        except (TypeError, ValueError):
            score = 0.0
        data["quality_score"] = score
        data.setdefault("bugs", [])
        data.setdefault("improvements", [])
        metrics = {"quality_score": score, "bugs_found": len(data["bugs"])}
    elif body.mode == "fix" and data.get("fixed_code"):
        result_code = data["fixed_code"]

    thread_id = body.thread_id or uuid.uuid4().hex
    first_line = body.code.strip().splitlines()[0][:60] if body.code.strip() else "code"
    activity_id = await log_activity(
        user["id"], "coding", body.mode, f"{body.mode.title()}: {first_line}",
        input={"code": body.code, "language": body.language}, output=data,
        metrics=metrics, thread_id=thread_id, code=result_code,
        model=res["model"], duration_ms=res["duration_ms"],
    )
    return {**res, "thread_id": thread_id, "activity_id": activity_id}
