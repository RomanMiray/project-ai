from aiogram.utils.keyboard import InlineKeyboardBuilder
from aiogram.types import InlineKeyboardMarkup, WebAppInfo

from config import WEB_APP_URL

def get_main_menu() -> InlineKeyboardMarkup:
    builder = InlineKeyboardBuilder()
    builder.button(
        text="Генерировать",
        web_app=WebAppInfo(url=WEB_APP_URL),
    )
    builder.button(
        text="Профиль",
        web_app=WebAppInfo(url=WEB_APP_URL + "?screen=profile"),
    )
    builder.button(
        text="Пополнить баланс",
        callback_data="topup",
    )
    builder.adjust(1, 2)

    return builder.as_markup()