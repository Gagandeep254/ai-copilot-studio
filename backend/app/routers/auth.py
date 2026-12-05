from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, Field
from pymongo.errors import DuplicateKeyError

from app.core.database import users
from app.core.deps import get_current_user
from app.core.security import create_token, hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])


class SignupIn(BaseModel):
    name: str = Field(min_length=2, max_length=60)
    email: EmailStr
    password: str = Field(min_length=6, max_length=72)
    role: str = Field(default="Developer", max_length=40)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


def public_user(u: dict) -> dict:
    return {"id": u["id"], "name": u["name"], "email": u["email"],
            "role": u.get("role", "Developer"), "prefs": u.get("prefs", {})}


@router.post("/signup")
async def signup(body: SignupIn):
    doc = {
        "name": body.name.strip(),
        "email": body.email.lower(),
        "password": hash_password(body.password),
        "role": body.role,
        "prefs": {"model": "", "thinking": False, "tone": "professional"},
        "created_at": datetime.now(UTC),
    }
    try:
        res = await users.insert_one(doc)
    except DuplicateKeyError:
        raise HTTPException(400, "An account with this email already exists") from None
    doc["id"] = str(res.inserted_id)
    return {"token": create_token(doc["id"]), "user": public_user(doc)}


@router.post("/login")
async def login(body: LoginIn):
    u = await users.find_one({"email": body.email.lower()})
    if not u or not verify_password(body.password, u["password"]):
        raise HTTPException(401, "Invalid email or password")
    u["id"] = str(u.pop("_id"))
    return {"token": create_token(u["id"]), "user": public_user(u)}


@router.get("/me")
async def me(user: dict = Depends(get_current_user)):
    return public_user(user)
