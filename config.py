import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).with_name(".env"))

WEB_APP_URL = os.getenv("WEB_APP_URL")
BOT_TOKEN = os.getenv("BOT_TOKEN")
if not WEB_APP_URL:
    raise RuntimeError("WEB_APP_URL is not set")
elif not BOT_TOKEN:
    raise RuntimeError("BOT_TOKEN is not set")
