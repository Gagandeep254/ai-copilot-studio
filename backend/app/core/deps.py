from bson import ObjectId
from bson.errors import InvalidId
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.database import users
from app.core.security import decode_token

bearer = HTTPBearer(auto_error=False)


async def get_current_user(creds: HTTPAuthorizationCredentials | None = Depends(bearer)) -> dict:
    unauthorized = HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    if not creds:
        raise unauthorized
    user_id = decode_token(creds.credentials)
    if not user_id:
        raise unauthorized
    try:
        user = await users.find_one({"_id": ObjectId(user_id)})
    except InvalidId:
        raise unauthorized from None
    if not user:
        raise unauthorized
    user["id"] = str(user.pop("_id"))
    return user
