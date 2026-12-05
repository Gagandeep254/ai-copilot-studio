from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.core.deps import get_current_user
from app.services.activity import log_activity
from app.services.memory import recall, remember
from app.services.runner import run_ai

router = APIRouter(prefix="/api/content", tags=["content"])

SYSTEM = "You are a personal-branding and social media expert for tech professionals. Reply ONLY with valid JSON."

RULES = {
    "linkedin": "a LinkedIn post: strong first-line hook, short paragraphs, 120-220 words, ends with a question",
    "twitter": "a Twitter/X thread of 3-5 tweets, each under 270 characters, separated by blank lines and numbered 1/, 2/ ...",
    "email_draft": "a newsletter-style email draft with a subject line on the first line",
}


class ContentIn(BaseModel):
    platform: Literal["linkedin", "twitter", "email_draft"] = "linkedin"
    topic: str = Field(min_length=3, max_length=500)
    audience: str = Field(default="software developers and recruiters", max_length=200)
    tone: str = "professional"
    draft: str = Field(default="", max_length=5000)
    thinking: bool = False


@router.post("/generate")
async def generate(body: ContentIn, user: dict = Depends(get_current_user)):
    past = await recall(user["id"], "content", body.topic)
    style = ("\nThe user's earlier posts (keep a consistent personal voice, never repeat them):\n"
             + "\n---\n".join(p[:600] for p in past)) if past else ""
    task = (f"Improve this draft into {RULES[body.platform]}:\n\"\"\"{body.draft}\"\"\""
            if body.draft.strip() else f"Write {RULES[body.platform]}.")
    prompt = f"""{task}
Author: {user['name']} ({user.get('role', 'Developer')})
Topic: {body.topic}
Audience: {body.audience}
Tone: {body.tone}{style}

Return JSON exactly like:
{{"post": "<the content>", "hashtags": ["#tag"], "improvement_tips": ["<tip>"]}}"""
    res = await run_ai(user, SYSTEM, prompt, thinking=body.thinking, temperature=0.8)
    post = res["data"].get("post", "")
    await remember(user["id"], "content", post)
    aid = await log_activity(user["id"], "content", body.platform,
                             f"{body.platform.replace('_', ' ').title()}: {body.topic[:80]}",
                             input=body.model_dump(), output=res["data"],
                             metrics={"words": len(post.split())},
                             model=res["model"], duration_ms=res["duration_ms"])
    return {**res, "activity_id": aid, "memory_used": len(past)}
