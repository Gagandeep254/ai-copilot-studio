from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.core.deps import get_current_user
from app.services.activity import log_activity
from app.services.runner import run_ai

router = APIRouter(prefix="/api/mentor", tags=["mentor"])

SYSTEM = ("You are a patient programming mentor. You teach step by step and never dump the "
          "full answer at once. Reply ONLY with valid JSON.")


class StartIn(BaseModel):
    problem: str = Field(min_length=3, max_length=4000)
    level: str = "beginner"
    language: str = "python"
    thinking: bool = False


class AskIn(BaseModel):
    problem: str = Field(max_length=4000)
    question: str = Field(min_length=1, max_length=2000)
    context: str = Field(default="", max_length=6000)
    thinking: bool = False


@router.post("/start")
async def start(body: StartIn, user: dict = Depends(get_current_user)):
    prompt = f"""A {body.level} student wants to learn how to solve this in {body.language}:
"{body.problem}"

Break it into 3 to 5 small steps. Return JSON exactly like:
{{"concept": "<the key concept in simple words>",
 "steps": [{{"title": "<step title>", "explanation": "<what to do and why>", "hint": "<a hint, not the answer>"}}],
 "partial_code": "<starter code with TODO comments>",
 "final_code": "<complete working solution>",
 "practice": "<one similar practice exercise>"}}"""
    res = await run_ai(user, SYSTEM, prompt, thinking=body.thinking)
    res["data"].setdefault("steps", [])
    aid = await log_activity(user["id"], "mentor", "lesson", f"Lesson: {body.problem[:80]}",
                             input=body.model_dump(), output=res["data"],
                             metrics={"steps": len(res["data"]["steps"])},
                             model=res["model"], duration_ms=res["duration_ms"])
    return {**res, "activity_id": aid}


@router.post("/ask")
async def ask(body: AskIn, user: dict = Depends(get_current_user)):
    prompt = f"""Problem being learned: "{body.problem}"
Lesson so far: {body.context[:4000]}

Student question: "{body.question}"
Answer clearly like a mentor (use a small example if useful). Return JSON exactly like:
{{"answer": "<your answer>"}}"""
    res = await run_ai(user, SYSTEM, prompt, thinking=body.thinking)
    await log_activity(user["id"], "mentor", "question", f"Q: {body.question[:80]}",
                       input=body.model_dump(), output=res["data"],
                       model=res["model"], duration_ms=res["duration_ms"])
    return res
