from aiogram import Router, F
from aiogram.types import CallbackQuery

router = Router()

@router.callback_query(F.data == "profile")
async def process_profile(callback: CallbackQuery):
    await callback.message.answer(f"Твой профиль:")
    await callback.answer()

@router.callback_query(F.data == "generate")
async def process_profile(callback: CallbackQuery):
    await callback.message.answer(f"Твой профиль:")
    await callback.answer()

@router.callback_query(F.data == "topup")
async def process_profile(callback: CallbackQuery):
    await callback.message.answer(f"Твой профиль:")
    await callback.answer()