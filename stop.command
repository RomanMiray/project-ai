#!/bin/bash
set -e
cd "$(dirname "$0")"
exec .venv/bin/python - <<'PY'
import os
from pathlib import Path
import signal
import psutil

root = Path.cwd()
stopped = 0
for process in psutil.process_iter(["pid", "cmdline"]):
    try:
        if process.pid == os.getpid() or not process.info["cmdline"]:
            continue
        if Path(process.cwd()) != root:
            continue
        if "python" not in Path(process.info["cmdline"][0]).name.lower():
            continue
        if not any(Path(arg).name == "dev.py" for arg in process.info["cmdline"][1:]):
            continue
        process.send_signal(signal.SIGINT)
        process.wait(timeout=20)
        stopped += 1
    except (psutil.NoSuchProcess, psutil.AccessDenied):
        continue
    except psutil.TimeoutExpired:
        raise SystemExit("Приложение ещё завершает работу. Повторите остановку через несколько секунд.")
print("Локальное приложение остановлено. Данные сохранены." if stopped else "Локальное приложение уже остановлено.")
PY
