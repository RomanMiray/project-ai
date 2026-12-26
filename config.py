import os
from pathlib import Path
from urllib.parse import urlsplit

from dotenv import load_dotenv

load_dotenv(Path(__file__).with_name(".env"))

WEB_APP_URL = os.getenv("WEB_APP_URL", "").strip()
BOT_TOKEN = os.getenv("BOT_TOKEN")
site = urlsplit(WEB_APP_URL)
local_url = (os.getenv("LOCAL_DEV") == "1" and site.scheme == "http"
             and site.hostname in {"localhost", "127.0.0.1"})
if not site.hostname or not (site.scheme == "https" or local_url) or any(
    char.isspace() for char in WEB_APP_URL
):
    raise RuntimeError("WEB_APP_URL must contain a valid HTTPS address for the website")
if not BOT_TOKEN:
    raise RuntimeError("BOT_TOKEN is not set")
