import os
from pathlib import Path
from contextlib import asynccontextmanager

import asyncpg

import config  # Load the shared .env before opening either process's pool.


@asynccontextmanager
async def database():
    pool = await asyncpg.create_pool(os.environ["DATABASE_URL"], min_size=1, max_size=5)
    try:
        async with pool.acquire() as conn, conn.transaction():
            # The bot and API can start against a new database simultaneously.
            await conn.execute("SELECT pg_advisory_xact_lock(306229801)")
            await conn.execute("""
                CREATE TABLE IF NOT EXISTS users (
                    telegram_id BIGINT PRIMARY KEY,
                    name TEXT NOT NULL,
                    username TEXT,
                    photo_url TEXT,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
                )
            """)
            await conn.execute("""
                CREATE TABLE IF NOT EXISTS schema_migrations (
                    name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
                )
            """)
            for path in sorted(Path(__file__).with_name("migrations").glob("*.sql")):
                if not await conn.fetchval("SELECT 1 FROM schema_migrations WHERE name = $1", path.name):
                    await conn.execute(path.read_text())
                    await conn.execute("INSERT INTO schema_migrations (name) VALUES ($1)", path.name)
        yield pool
    finally:
        await pool.close()


async def save_user(pool, telegram_id, name, username, photo_url=None, *, from_bot=False):
    return await pool.fetchrow("""
        INSERT INTO users (telegram_id, name, username, photo_url)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (telegram_id) DO UPDATE SET
            name = EXCLUDED.name, username = EXCLUDED.username,
            photo_url = CASE WHEN $5 THEN users.photo_url ELSE EXCLUDED.photo_url END
        RETURNING telegram_id, name, username, photo_url, is_admin
    """, telegram_id, name, username, photo_url, from_bot)
