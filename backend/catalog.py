import asyncio
import json
from io import BytesIO
from typing import Literal, Optional
from uuid import UUID
import warnings

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, Response, UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError
from pydantic import BaseModel, ConfigDict, Field, ValidationError, model_validator

from backend.access import require_admin
from backend.scenario_settings import AspectRatio, PhotoField, ScenarioSettings

router = APIRouter()
PUBLIC_COLUMNS = "id, title, description, category, section, photo_count, aspect_ratio, version, media_type, settings"
ADMIN_COLUMNS = PUBLIC_COLUMNS + ", prompt, published, created_at, updated_at, provider, model"
UPLOAD_LIMIT = 8 * 1024 * 1024


class ScenarioInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    id: UUID
    version: int = Field(default=1, ge=1)
    title: str = Field(min_length=1, max_length=120)
    description: str = Field(default="", max_length=2000)
    category: str = Field(min_length=1, max_length=60)
    section: Literal["new", "popular"] = "new"
    prompt: str = Field(min_length=1, max_length=12000)
    photo_count: int = Field(default=1, ge=1, le=6)
    aspect_ratio: AspectRatio = "3:4"
    published: bool = False
    media_type: Literal["photo", "video"] = "photo"
    provider: str = Field(default="", max_length=100)
    model: str = Field(default="", max_length=150)
    settings: Optional[ScenarioSettings] = None

    @model_validator(mode="after")
    def normalize_settings(self):
        if self.settings is None:
            self.settings = ScenarioSettings(
                formats=[self.aspect_ratio],
                fields=[PhotoField(key="photos", label="Исходные фотографии", count=self.photo_count)],
            )
        if bool(self.provider) != bool(self.model):
            raise ValueError("Укажите провайдера и модель вместе")
        if self.media_type == "photo" and self.settings.duration is not None:
            raise ValueError("Длительность задаётся только для видео")
        self.aspect_ratio = self.settings.formats[0]
        self.photo_count = min(6, max(1, sum(
            field.count for field in self.settings.fields if isinstance(field, PhotoField)
        )))
        return self


def scenario_response(row, *, admin=False):
    item = dict(row)
    settings = json.loads(item["settings"]) if item["settings"] is not None else ScenarioSettings(
        formats=[item["aspect_ratio"]],
        fields=[PhotoField(key="photos", label="Исходные фотографии", count=item["photo_count"])],
    ).model_dump(mode="json")
    if not admin:
        settings["shots"] = [{"label": shot["label"]} for shot in settings["shots"]]
    return {**item, "settings": settings}


def parse_data(data):
    try:
        return ScenarioInput.model_validate_json(data)
    except ValidationError:
        raise HTTPException(422, "Проверьте обязательные поля, длину текста и настройки сценария")


def normalize_cover(raw):
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(BytesIO(raw)) as original:
                if original.format not in {"JPEG", "PNG", "WEBP"}:
                    raise ValueError
                if original.width * original.height > 25_000_000:
                    raise ValueError
                picture = ImageOps.exif_transpose(original)
                picture.thumbnail((1280, 1280))
                # Flatten transparency and remove metadata before publishing the image.
                rgba = picture.convert("RGBA")
                image = Image.new("RGB", rgba.size, "white")
                image.paste(rgba, mask=rgba.getchannel("A"))
                output = BytesIO()
                image.save(output, format="JPEG", quality=85, optimize=True)
                return output.getvalue()
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError,
            Image.DecompressionBombWarning):
        raise HTTPException(422, "Загрузите JPG, PNG или WebP до 25 мегапикселей")


async def read_cover(file):
    raw = await file.read(UPLOAD_LIMIT + 1)
    if len(raw) > UPLOAD_LIMIT:
        raise HTTPException(413, "Обложка должна быть меньше 8 МБ")
    return await asyncio.to_thread(normalize_cover, raw)


@router.get("/scenarios/categories")
async def categories(request: Request):
    rows = await request.app.state.pool.fetch(
        "SELECT DISTINCT category FROM scenarios WHERE published ORDER BY category")
    return [row["category"] for row in rows]


@router.get("/scenarios")
async def list_scenarios(
    request: Request, response: Response,
    q: str = Query(default="", max_length=120),
    category: str = Query(default="", max_length=60),
    section: str = Query(default="", pattern="^(new|popular)?$"),
    ids: Optional[str] = Query(default=None, max_length=4000),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=24, ge=1, le=100),
):
    selected = None
    if ids is not None:
        try:
            selected = [UUID(value) for value in ids.split(",") if value]
        except ValueError:
            raise HTTPException(422, "Некорректные идентификаторы")
    rows = await request.app.state.pool.fetch(f"""
        SELECT {PUBLIC_COLUMNS} FROM scenarios
        WHERE published AND ($1 = '' OR title ILIKE '%' || $1 || '%' OR description ILIKE '%' || $1 || '%')
            AND ($2 = '' OR category = $2) AND ($3 = '' OR section = $3)
            AND ($4::uuid[] IS NULL OR id = ANY($4))
        ORDER BY created_at DESC, id DESC LIMIT $5 OFFSET $6
    """, q.strip(), category, section, selected, limit + 1, offset)
    response.headers["Cache-Control"] = "no-store"
    return {"items": [scenario_response(row) for row in rows[:limit]], "has_more": len(rows) > limit}


@router.get("/scenarios/{scenario_id}/cover")
async def cover(scenario_id: UUID, request: Request):
    data = await request.app.state.pool.fetchval(
        "SELECT cover FROM scenarios WHERE id = $1 AND published", scenario_id)
    if data is None:
        raise HTTPException(404, "Обложка недоступна")
    return Response(bytes(data), media_type="image/jpeg",
                    headers={"Cache-Control": "public, max-age=60", "X-Content-Type-Options": "nosniff"})


@router.get("/admin/scenarios", dependencies=[Depends(require_admin)])
async def admin_scenarios(
    request: Request, response: Response,
    q: str = Query(default="", max_length=120),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
):
    rows = await request.app.state.pool.fetch(f"""
        SELECT {ADMIN_COLUMNS} FROM scenarios
        WHERE ($1 = '' OR title ILIKE '%' || $1 || '%')
        ORDER BY created_at DESC, id DESC LIMIT $2 OFFSET $3
    """, q.strip(), limit + 1, offset)
    response.headers["Cache-Control"] = "no-store"
    return {"items": [scenario_response(row, admin=True) for row in rows[:limit]], "has_more": len(rows) > limit}


@router.get("/admin/scenarios/{scenario_id}/cover", dependencies=[Depends(require_admin)])
async def admin_cover(scenario_id: UUID, request: Request):
    data = await request.app.state.pool.fetchval("SELECT cover FROM scenarios WHERE id = $1", scenario_id)
    if data is None:
        raise HTTPException(404, "Сценарий не найден")
    return Response(bytes(data), media_type="image/jpeg", headers={"Cache-Control": "no-store"})


@router.post("/admin/scenarios", dependencies=[Depends(require_admin)], status_code=201)
async def create_scenario(
    request: Request, response: Response, data: str = Form(..., max_length=48000),
    cover: UploadFile = File(...),
):
    item = parse_data(data)
    image = await read_cover(cover)
    row = await request.app.state.pool.fetchrow(f"""
        INSERT INTO scenarios
            (id, title, description, category, section, prompt, photo_count, aspect_ratio, published, cover,
             media_type, provider, model, settings)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
        ON CONFLICT (id) DO NOTHING RETURNING {ADMIN_COLUMNS}
    """, item.id, item.title, item.description, item.category, item.section, item.prompt,
        item.photo_count, item.aspect_ratio, item.published, image,
        item.media_type, item.provider, item.model, item.settings.model_dump_json())
    if not row:
        raise HTTPException(409, "Этот сценарий уже сохранён. Откройте его из списка для редактирования")
    response.headers["Cache-Control"] = "no-store"
    return scenario_response(row, admin=True)


@router.put("/admin/scenarios/{scenario_id}", dependencies=[Depends(require_admin)])
async def update_scenario(
    scenario_id: UUID, request: Request, response: Response,
    data: str = Form(..., max_length=48000), cover: Optional[UploadFile] = File(default=None),
):
    item = parse_data(data)
    if scenario_id != item.id:
        raise HTTPException(422, "Идентификатор сценария не совпадает")
    image = await read_cover(cover) if cover else None
    row = await request.app.state.pool.fetchrow(f"""
        UPDATE scenarios SET title=$2, description=$3, category=$4, section=$5, prompt=$6,
            photo_count=$7, aspect_ratio=$8, published=$9, cover=coalesce($10, cover),
            media_type=$12, provider=$13, model=$14, settings=$15,
            version=version+1, updated_at=now()
        WHERE id=$1 AND version=$11 RETURNING {ADMIN_COLUMNS}
    """, item.id, item.title, item.description, item.category, item.section, item.prompt,
        item.photo_count, item.aspect_ratio, item.published, image, item.version,
        item.media_type, item.provider, item.model, item.settings.model_dump_json())
    if not row:
        raise HTTPException(409, "Карточка уже изменена. Откройте её заново из списка")
    response.headers["Cache-Control"] = "no-store"
    return scenario_response(row, admin=True)
