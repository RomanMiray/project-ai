import os

from aiogram import Router
from aiogram.filters import Command
from aiogram.types import Message

from backend.storage import save_user
from keyboards.main_menu import get_main_menu

router = Router()

@router.message(Command("start"))
async def cmd_start(message: Message, pool):
    user = message.from_user
    if user is None or user.is_bot:
        return
    await save_user(pool, user.id, user.full_name, user.username, from_bot=True)
    if os.environ.get("LOCAL_DEV") == "1":
        await message.answer("Аккаунт создан в локальной базе. Открой сайт на Mac в браузере — http://127.0.0.1:8001")
        return
    await message.answer(f"<b>Привет! Вот что я умею:</b>", reply_markup=get_main_menu())


@router.message(Command("id"))
async def cmd_id(message: Message):
    if message.from_user:
        await message.answer(f"Твой Telegram ID: <code>{message.from_user.id}</code>")
