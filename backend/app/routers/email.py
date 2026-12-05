from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.core.deps import get_current_user
from app.services.activity import log_activity
from app.services.memory import recall, remember
from app.services.runner import run_ai

router = APIRouter(prefix="/api/email", tags=["email"])

SYSTEM = "You are an expert career coach and business email writer. Reply ONLY with valid JSON."


class GenerateIn(BaseModel):
    purpose: str = Field(min_length=3, max_length=500)
    recipient: str = Field(default="Hiring Manager", max_length=200)
    context: str = Field(default="", max_length=3000)
    tone: str = "professional"
    thinking: bool = False


class SimulateIn(BaseModel):
    email: str = Field(min_length=10, max_length=6000)
    persona: str = Field(default="busy hiring manager at a tech company", max_length=300)
    scenario: str = "realistic"  # realistic | positive | negative | neutral
    thinking: bool = False


@router.post("/generate")
async def generate_email(body: GenerateIn, user: dict = Depends(get_current_user)):
    past = await recall(user["id"], "email", body.purpose)
    style = ("\nPrevious emails by this user (match their style, do not copy):\n"
             + "\n---\n".join(past)) if past else ""
    prompt = f"""Write a cold email.
Sender: {user['name']} ({user.get('role', 'Developer')})
Recipient: {body.recipient}
Purpose: {body.purpose}
Extra context: {body.context or 'none'}
Tone: {body.tone}{style}

Write two different versions for A/B testing (B must use a different hook). Keep each under 150 words.
Return JSON exactly like:
{{"variant_a": {{"subject": "<subject>", "body": "<email body>"}},
 "variant_b": {{"subject": "<subject>", "body": "<email body>"}},
 "tips": ["<tip to improve response rate>"]}}"""
    res = await run_ai(user, SYSTEM, prompt, thinking=body.thinking, temperature=0.7)
    a = res["data"].get("variant_a") or {}
    await remember(user["id"], "email", f"{a.get('subject', '')}\n{a.get('body', '')}")
    aid = await log_activity(user["id"], "email", "generate", f"Email: {body.purpose[:80]}",
                             input=body.model_dump(), output=res["data"],
                             model=res["model"], duration_ms=res["duration_ms"])
    return {**res, "activity_id": aid, "memory_used": len(past)}


@router.post("/simulate")
async def simulate_reply(body: SimulateIn, user: dict = Depends(get_current_user)):
    mood = ("Reply the way a real person would most likely reply." if body.scenario == "realistic"
            else f"Your reply must be {body.scenario}.")
    prompt = f"""You are a {body.persona}. You just received this email:
\"\"\"{body.email}\"\"\"
{mood}

Then step out of character and evaluate the email.
Return JSON exactly like:
{{"reply": "<your reply as the recipient>", "sentiment": "positive|negative|neutral",
 "success_score": <0-100 chance this email gets a good response>,
 "analysis": "<what worked and what did not>",
 "follow_up_suggestions": ["<what the sender should send next>"]}}"""
    res = await run_ai(user, SYSTEM, prompt, thinking=body.thinking, temperature=0.8)
    try:
        score = int(max(0, min(100, float(res["data"].get("success_score", 0)))))
    except (TypeError, ValueError):
        score = 0
    res["data"]["success_score"] = score
    aid = await log_activity(user["id"], "email", "simulate",
                             f"Reply sim ({body.scenario}): {body.email[:60]}",
                             input=body.model_dump(), output=res["data"],
                             metrics={"success_score": score},
                             model=res["model"], duration_ms=res["duration_ms"])
    return {**res, "activity_id": aid}
