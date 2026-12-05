import pytest
from bson import ObjectId
from fastapi import HTTPException

from app.core.config import Settings
from app.core.security import create_token, decode_token, hash_password, verify_password
from app.core.utils import serialize, to_object_id


def test_password_hashing():
    hashed = hash_password("secret123")
    assert hashed != "secret123"
    assert verify_password("secret123", hashed)
    assert not verify_password("wrong-pass", hashed)
    assert not verify_password("secret123", "not-a-bcrypt-hash")


def test_token_round_trip_and_tampering():
    token = create_token("abc123")
    assert decode_token(token) == "abc123"
    assert decode_token(token[:-2] + "xx") is None
    assert decode_token("garbage") is None


@pytest.mark.parametrize("weak", ["", "change_me", "change_this_to_a_long_random_string", "short"])
def test_weak_jwt_secret_is_replaced(weak):
    secret = Settings(jwt_secret=weak).jwt_secret
    assert secret != weak and len(secret) >= 32


def test_strong_jwt_secret_is_kept():
    strong = "k" * 48
    assert Settings(jwt_secret=strong).jwt_secret == strong


def test_serialize_and_object_ids():
    oid = ObjectId()
    assert serialize({"_id": oid, "name": "x"}) == {"id": str(oid), "name": "x"}
    assert serialize(None) is None
    assert to_object_id(str(oid)) == oid
    with pytest.raises(HTTPException) as err:
        to_object_id("not-an-id")
    assert err.value.status_code == 404
