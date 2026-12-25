from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from typing import Optional

from backend import auth


def is_admin(app, user):
    return user["is_admin"] or user["telegram_id"] == getattr(app.state, "local_admin_id", None)


def public_user(app, row):
    return {**dict(row), "is_admin": is_admin(app, row)}


async def current_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(HTTPBearer(auto_error=False)),
):
    if not credentials:
        raise HTTPException(401, "Требуется вход")
    user_id = auth.session_user(credentials.credentials)
    row = await request.app.state.pool.fetchrow(
        "SELECT telegram_id, name, username, photo_url, is_admin FROM users WHERE telegram_id = $1", user_id)
    if not row:
        raise HTTPException(401, "Войдите снова")
    return row


async def require_admin(request: Request, user=Depends(current_user)):
    if not is_admin(request.app, user):
        raise HTTPException(403, "Доступ разрешён администратору")
    return user
