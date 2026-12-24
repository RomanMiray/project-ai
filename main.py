import asyncio
import logging

from aiogram import Bot, Dispatcher
from aiogram.client.default import DefaultBotProperties
from aiogram.enums import ParseMode

from backend.storage import database
from config import BOT_TOKEN
from handlers import messages
from handlers import callbacks


async def main() -> None:
    logging.basicConfig(level=logging.INFO)

    bot = Bot(
        token=BOT_TOKEN,
        default=DefaultBotProperties(parse_mode=ParseMode.HTML),
    )
    dp = Dispatcher()

    dp.include_routers(
        messages.router,
        callbacks.router,
    )

    async with database() as pool:
        await bot.delete_webhook()
        await dp.start_polling(bot, pool=pool)


if __name__ == "__main__":
    asyncio.run(main())
