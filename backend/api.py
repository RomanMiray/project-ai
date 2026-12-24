import asyncio
import os
from contextlib import asynccontextmanager
from urllib.parse import urlsplit

import aiohttp
from fastapi import Depends, FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field

from backend import auth
from backend.storage import database, save_user
from config import WEB_APP_URL


@asynccontextmanager
async def lifespan(app):
    async with database() as pool:
        app.state.pool = pool
        yield


app = FastAPI(lifespan=lifespan)
site = urlsplit(WEB_APP_URL)
app.add_middleware(CORSMiddleware, allow_origins=[f"{site.scheme}://{site.netloc}"],
                   allow_methods=["GET", "POST"], allow_headers=["Authorization", "Content-Type"])


class MiniLogin(BaseModel):
    init_data: str = Field(min_length=1, max_length=16384)


class CodeLogin(BaseModel):
    code: str = Field(min_length=1, max_length=4096)
    verifier: str = Field(pattern=r"^[A-Za-z0-9._~-]{43,128}$")


async def login(profile):
    row = await save_user(app.state.pool, *profile)
    return {"token": auth.session_token(row["telegram_id"]), "user": dict(row)}


@app.post("/auth/mini-app")
async def mini_app(body: MiniLogin, response: Response):
    response.headers["Cache-Control"] = "no-store"
    return await login(auth.mini_app_user(body.init_data))


@app.get("/auth/config")
async def login_config():
    return {"client_id": auth.CLIENT_ID, "redirect_uri": WEB_APP_URL}


@app.post("/auth/website")
async def website(body: CodeLogin, response: Response):
    response.headers["Cache-Control"] = "no-store"
    secret = os.environ.get("TELEGRAM_CLIENT_SECRET")
    if not secret:
        raise HTTPException(503, "Вход через сайт ещё не настроен")
    try:
        async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=10)) as client:
            async with client.post(auth.ISSUER + "/token", auth=aiohttp.BasicAuth(auth.CLIENT_ID, secret),
                                   data={"grant_type": "authorization_code", "code": body.code,
                                         "client_id": auth.CLIENT_ID, "redirect_uri": WEB_APP_URL,
                                         "code_verifier": body.verifier}) as result:
                if result.status >= 500:
                    raise HTTPException(503, "Telegram временно недоступен")
                if result.status != 200:
                    raise HTTPException(401, "Повторите вход через Telegram")
                token = (await result.json())["id_token"]
    except (aiohttp.ClientError, asyncio.TimeoutError, ValueError, KeyError):
        raise HTTPException(503, "Не удалось получить ответ Telegram")
    return await login(await asyncio.to_thread(auth.website_user, token))


@app.get("/me")
async def me(response: Response, credentials: HTTPAuthorizationCredentials = Depends(HTTPBearer(auto_error=False))):
    response.headers["Cache-Control"] = "no-store"
    if not credentials:
        raise HTTPException(401, "Требуется вход")
    user_id = auth.session_user(credentials.credentials)
    row = await app.state.pool.fetchrow(
        "SELECT telegram_id, name, username, photo_url FROM users WHERE telegram_id = $1", user_id)
    if not row:
        raise HTTPException(401, "Войдите снова")
    return dict(row)
