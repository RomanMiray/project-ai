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
    await message.answer(f"<b>Привет! Вот что я умею:</b>", reply_markup=get_main_menu())
