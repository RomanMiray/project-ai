"""Local website and PostgreSQL. Run through start.command."""
import argparse
from contextlib import contextmanager
import fcntl
import json
import os
from pathlib import Path
import secrets
import socket
import subprocess
import sys
import tempfile
from urllib.parse import urlencode

import pgserver
import psutil
import uvicorn

ROOT = Path(__file__).resolve().parent


@contextmanager
def local_database(data):
    with (data.parent / (data.name + ".lock")).open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise SystemExit("Локальная база уже используется другим запуском Lumina.")
        with run_postgres(data) as uri:
            yield uri


@contextmanager
def run_postgres(data):
    binaries = Path(pgserver.__file__).parent / "pginstall" / "bin"
    if not (data / "PG_VERSION").exists():
        subprocess.run([str(binaries / "initdb"), "-D", str(data), "-U", "postgres",
                        "--auth-local=trust", "--auth-host=scram-sha-256"], check=True,
                       stdout=subprocess.DEVNULL)
    control = [str(binaries / "pg_ctl"), "-D", str(data)]
    pid_file = data / "postmaster.pid"
    if pid_file.exists():
        try:
            pid = int(pid_file.read_text().splitlines()[0])
            if pid > 0:
                command = psutil.Process(pid).cmdline()
                if command[:3] == [str(binaries / "postgres"), "-D", str(data)]:
                    print("Останавливаем PostgreSQL, оставшийся после предыдущего запуска.", flush=True)
                    subprocess.run(control + ["-w", "-m", "fast", "stop"], check=True)
        except (FileNotFoundError, psutil.NoSuchProcess):
            pass  # PostgreSQL handles a PID file left by a dead process.
        except (IndexError, ValueError, psutil.AccessDenied):
            raise SystemExit(f"Не удалось проверить процесс PostgreSQL. Журнал: {data / 'log'}")

    # A short socket path also supports project directories containing spaces.
    with tempfile.TemporaryDirectory(prefix="lumina-pg-", dir="/private/tmp") as sockets:
        subprocess.run(control + ["-w", "-o", f"-h '' -k {sockets}",
                                  "-l", str(data / "log"), "start"], check=True)
        try:
            yield "postgresql://postgres@/postgres?" + urlencode({"host": sockets})
        finally:
            subprocess.run(control + ["-w", "-m", "fast", "stop"], check=True)


def local_app(url):
    from fastapi import HTTPException, Request, Response
    from fastapi.staticfiles import StaticFiles
    from starlette.middleware.trustedhost import TrustedHostMiddleware
    from backend.api import app, login

    app.state.local_admin_id = -1
    key = secrets.token_urlsafe(32)
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])

    @app.get("/js/api-config.js")
    async def configuration():
        script = f"export const apiUrl = {json.dumps(url)};\nexport const localKey = {json.dumps(key)};"
        return Response(script, media_type="text/javascript", headers={"Cache-Control": "no-store"})

    @app.post("/auth/local")
    async def local_login(request: Request):
        if request.headers.get("origin") != url or not secrets.compare_digest(
            request.headers.get("x-local-key", ""), key
        ):
            raise HTTPException(403)
        result = await login((-1, "Локальный профиль", "local_dev", None))
        return Response(json.dumps(result), media_type="application/json",
                        headers={"Cache-Control": "no-store"})

    @app.get("/")
    @app.get("/index.html")
    async def index():
        html = (ROOT / "webapp" / "index.html").read_text()
        html = html.replace('<script src="https://telegram.org/js/telegram-web-app.js"></script>', "")
        return Response(html, media_type="text/html")

    app.mount("/", StaticFiles(directory=ROOT / "webapp", html=True))
    return app


def main():
    parser = argparse.ArgumentParser(description="Запуск Lumina на Mac")
    parser.add_argument("--bot", action="store_true", help="Также запустить Telegram-бота")
    args = parser.parse_args()
    url = "http://127.0.0.1:8001"
    with socket.socket() as check:
        try:
            check.bind(("127.0.0.1", 8001))
        except OSError:
            sys.exit(f"Порт 8001 уже занят. Проверьте {url} или остановите предыдущий запуск.")

    os.environ["LOCAL_DEV"] = "1"
    os.environ["WEB_APP_URL"] = url
    data = ROOT / ".local" / "postgres"
    data.mkdir(parents=True, exist_ok=True)
    data.chmod(0o700)
    with local_database(data) as database_url:
        os.environ["DATABASE_URL"] = database_url
        app = local_app(url)
        bot = None
        try:
            if args.bot:
                bot = subprocess.Popen([sys.executable, str(ROOT / "main.py")], cwd=ROOT)
            print(f"\nLumina — {url}\nБаза данных — {data}\nОстановка — Ctrl+C\n", flush=True)
            uvicorn.run(app, host="127.0.0.1", port=8001, proxy_headers=False)
        finally:
            if bot and bot.poll() is None:
                bot.terminate()
                try:
                    bot.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    bot.kill()
                    bot.wait()


if __name__ == "__main__":
    main()
