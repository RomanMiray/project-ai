#!/bin/bash
set -e
cd "$(dirname "$0")"
if [ ! -x .venv/bin/python ]; then
  python3 -m venv .venv
fi
if ! .venv/bin/python -c 'import pgserver, uvicorn, asyncpg, aiogram, jwt, fastapi, PIL, python_multipart' >/dev/null 2>&1; then
  .venv/bin/python -m pip install -r requirements-dev.txt
fi
exec .venv/bin/python dev.py "$@"
