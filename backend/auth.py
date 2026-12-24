import hashlib
import hmac
import json
import time
from urllib.parse import parse_qsl

import jwt
from fastapi import HTTPException

from config import BOT_TOKEN

ISSUER = "https://oauth.telegram.org"
CLIENT_ID = BOT_TOKEN.split(":", 1)[0]
SESSION_KEY = hmac.digest(BOT_TOKEN.encode(), b"Lumina API session v1", "sha256")
keys = jwt.PyJWKClient(ISSUER + "/.well-known/jwks.json", timeout=8)


def mini_app_user(raw):
    try:
        fields = dict(parse_qsl(raw, strict_parsing=True))
        signature = fields.pop("hash")
        check = "\n".join(f"{key}={fields[key]}" for key in sorted(fields))
        secret = hmac.digest(b"WebAppData", BOT_TOKEN.encode(), "sha256")
        expected = hmac.new(secret, check.encode(), hashlib.sha256).hexdigest()
        age = time.time() - int(fields["auth_date"])
        if not hmac.compare_digest(signature, expected) or not -30 <= age <= 600:
            raise ValueError
        user = json.loads(fields["user"])
        return (int(user["id"]), " ".join(filter(None, (user["first_name"], user.get("last_name")))),
                user.get("username"), user.get("photo_url"))
    except (ValueError, KeyError, TypeError):
        raise HTTPException(401, "Недействительные данные Telegram")


def website_user(token):
    try:
        key = keys.get_signing_key_from_jwt(token)
        claims = jwt.decode(token, key.key, algorithms=["RS256"], issuer=ISSUER,
                            audience=CLIENT_ID, options={"require": ["exp", "iat", "sub", "id", "name"]})
        return (int(claims["id"]), claims["name"], claims.get("preferred_username"), claims.get("picture"))
    except jwt.PyJWKClientConnectionError:
        raise HTTPException(503, "Telegram временно недоступен")
    except (jwt.PyJWTError, TypeError, ValueError):
        raise HTTPException(401, "Недействительный ответ Telegram")


def session_token(user_id):
    return jwt.encode({"sub": str(user_id), "aud": "lumina-api", "exp": int(time.time()) + 86400},
                      SESSION_KEY, algorithm="HS256")


def session_user(token):
    try:
        claims = jwt.decode(token, SESSION_KEY, algorithms=["HS256"], audience="lumina-api",
                            options={"require": ["sub", "exp"]})
        return int(claims["sub"])
    except (jwt.PyJWTError, ValueError):
        raise HTTPException(401, "Войдите снова")
