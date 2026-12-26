"""Integration coverage for catalog permissions, publishing and persisted migrations."""
import asyncio
from io import BytesIO
import json
import os
from pathlib import Path
import tempfile
import unittest
from uuid import uuid4

os.environ["BOT_TOKEN"] = "12345:test_token"
os.environ["WEB_APP_URL"] = "https://example.test/"

import httpx
from PIL import Image

from backend.api import app
from backend.auth import session_token
from backend.storage import database, save_user
from dev import local_database


class CatalogTests(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory(prefix="lumina-catalog-", dir="/private/tmp")
        cls.data = Path(cls.temp.name) / "database with spaces"
        cls.data.mkdir()
        cls.postgres = local_database(cls.data)
        os.environ["DATABASE_URL"] = cls.postgres.__enter__()

    @classmethod
    def tearDownClass(cls):
        cls.postgres.__exit__(None, None, None)
        cls.temp.cleanup()

    async def test_admin_publication_and_migrations(self):
        async with app.router.lifespan_context(app):
            await save_user(app.state.pool, 101, "Admin", "admin")
            await save_user(app.state.pool, 102, "Visitor", "visitor")
            await app.state.pool.execute("UPDATE users SET is_admin = TRUE WHERE telegram_id = 101")
            await save_user(app.state.pool, 101, "Admin", "admin")
            admin = {"Authorization": "Bearer " + session_token(101)}
            visitor = {"Authorization": "Bearer " + session_token(102)}
            image = BytesIO()
            Image.new("RGB", (20, 30), "red").save(image, format="PNG")
            cover = {"cover": ("example.png", image.getvalue(), "image/png")}
            data = dict(id=str(uuid4()), title="Семья в Париже", description="Описание",
                        category="Семья", prompt="Private generation instruction", published=False)
            async with httpx.AsyncClient(
                transport=httpx.ASGITransport(app), base_url="https://example.test"
            ) as client:
                self.assertEqual((await client.get("/admin/scenarios")).status_code, 401)
                self.assertEqual((await client.get("/admin/scenarios", headers=visitor)).status_code, 403)
                self.assertTrue((await client.get("/me", headers=admin)).json()["is_admin"])
                self.assertFalse((await client.get("/me", headers=visitor)).json()["is_admin"])
                for headers, code in [({}, 401), (visitor, 403)]:
                    result = await client.post("/admin/scenarios", headers=headers,
                                               data={"data": json.dumps(data)}, files=cover)
                    self.assertEqual(result.status_code, code)
                invalid = await client.post("/admin/scenarios", headers=admin,
                    data={"data": json.dumps({**data, "title": "   "})}, files=cover)
                self.assertEqual(invalid.status_code, 422)
                invalid = await client.post("/admin/scenarios", headers=admin,
                    data={"data": json.dumps(data)}, files={"cover": ("fake.png", b"not an image", "image/png")})
                self.assertEqual(invalid.status_code, 422)

                async def create():
                    return await client.post("/admin/scenarios", headers=admin,
                                             data={"data": json.dumps(data)}, files=cover)
                first, duplicate = await asyncio.gather(create(), create())
                self.assertEqual(sorted([first.status_code, duplicate.status_code]), [201, 409])
                self.assertEqual((await client.get("/scenarios")).json()["items"], [])
                image_path = "/scenarios/" + data["id"] + "/cover"
                self.assertEqual((await client.get(image_path)).status_code, 404)
                self.assertEqual((await client.get("/admin" + image_path, headers=admin)).status_code, 200)

                endpoint = "/admin/scenarios/" + data["id"]
                settings = {
                    "formats": ["9:16", "3:4"], "duration": 8,
                    "fields": [
                        {"key": "woman", "kind": "photo", "label": "Фото женщины", "count": 1},
                        {"key": "side", "kind": "choice", "label": "Сторона", "options": ["Слева", "Справа"]},
                    ],
                    "shots": [{"label": "Общий план", "prompt": "Private shot instruction"}],
                }
                data.update(published=True, version=1, media_type="video",
                            provider="example-provider", model="example-model", settings=settings)
                result = await client.put(endpoint, headers=admin, data={"data": json.dumps(data)})
                self.assertEqual(result.status_code, 200, result.text)
                self.assertEqual(result.json()["version"], 2)
                self.assertEqual((await client.put(endpoint, headers=admin,
                    data={"data": json.dumps(data)})).status_code, 409)
                listing = (await client.get("/scenarios", params={"q": "Париже", "category": "Семья"})).json()
                self.assertEqual(len(listing["items"]), 1)
                public = listing["items"][0]
                self.assertEqual(public["media_type"], "video")
                self.assertEqual(public["settings"]["formats"], settings["formats"])
                self.assertEqual(public["settings"]["fields"][1]["options"], ["Слева", "Справа"])
                self.assertEqual(public["settings"]["shots"], [{"label": "Общий план"}])
                self.assertNotIn("provider", public)
                self.assertNotIn("model", public)
                self.assertNotIn("prompt", public)
                self.assertEqual(result.json()["settings"]["shots"], settings["shots"])
                self.assertEqual(result.json()["model"], "example-model")
                self.assertNotIn("cover", listing["items"][0])
                self.assertEqual((await client.get("/scenarios/categories")).json(), ["Семья"])
                picture = await client.get(image_path)
                self.assertEqual(picture.headers["content-type"], "image/jpeg")
                self.assertEqual(Image.open(BytesIO(picture.content)).size, (20, 30))
                self.assertEqual((await client.get("/scenarios", params={"ids": str(uuid4())})).json()["items"], [])
                self.assertEqual((await client.get("/scenarios", params={"offset": 1})).json()["items"], [])
                self.assertEqual((await client.get("/scenarios", params={"ids": "broken"})).status_code, 422)

                data.update(published=False, version=2)
                self.assertEqual((await client.put(endpoint, headers=admin,
                    data={"data": json.dumps(data)})).status_code, 200)
                self.assertEqual((await client.get("/scenarios")).json()["items"], [])
                self.assertEqual((await client.get(image_path)).status_code, 404)
                self.assertEqual((await client.get("/admin/scenarios", headers=admin)).json()["items"][0]["prompt"],
                                 data["prompt"])
                cors = await client.options(endpoint, headers={
                    "Origin": "https://example.test", "Access-Control-Request-Method": "PUT",
                    "Access-Control-Request-Headers": "authorization"})
                self.assertEqual(cors.status_code, 200)
                self.assertEqual(cors.headers["access-control-allow-origin"], "https://example.test")

        # A fresh application lifecycle reuses the rows and applies each migration once.
        async with database() as pool:
            self.assertEqual(await pool.fetchval("SELECT count(*) FROM scenarios"), 1)
            self.assertEqual(await pool.fetchval("SELECT count(*) FROM schema_migrations"), 3)
            self.assertEqual(await pool.fetchval("SELECT name FROM users WHERE telegram_id=102"), "Visitor")
            self.assertEqual(await pool.fetchval("SELECT photo_count FROM scenarios"), 1)


if __name__ == "__main__":
    unittest.main()
