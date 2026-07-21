"""
API + servidor estático para el agregador de noticias.
"""
import asyncio
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from fetcher import get_category_articles, warm_all_categories
from sources import CATEGORIES

VALID_CATEGORY_KEYS = {c["key"] for c in CATEGORIES}
FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"

app = FastAPI(title="Agregador de Noticias")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def _startup():
    asyncio.create_task(warm_all_categories())


def _article_to_dict(a) -> dict:
    return {
        "id": a.id,
        "title": a.title,
        "link": a.link,
        "source": a.source,
        "category": a.category,
        "published": a.published.isoformat() if a.published else None,
        "thumbnail": a.thumbnail,
        "bias": a.bias,
        "bias_label": a.bias_label,
        "summary": a.summary,
    }


@app.get("/api/categories")
async def api_categories():
    return CATEGORIES


@app.get("/api/news")
async def api_news(
    category: str = Query(...),
    range: str = Query("today", pattern="^(today|week)$"),
    tz_offset: int = Query(0, description="Minutos a sumar a UTC para obtener la hora local del cliente"),
):
    if category not in VALID_CATEGORY_KEYS:
        raise HTTPException(status_code=404, detail="Categoría desconocida")

    articles = await get_category_articles(category)

    offset = timedelta(minutes=tz_offset)
    now_local = datetime.now(timezone.utc) + offset
    today_local_date = now_local.date()
    week_start_date = today_local_date - timedelta(days=7)

    filtered = []
    for a in articles:
        if a.published is None:
            continue
        local_pub = a.published + offset
        pub_date = local_pub.date()

        if range == "today":
            if pub_date == today_local_date:
                filtered.append(a)
        else:  # week: días anteriores a hoy, hasta 7 días de antigüedad
            if week_start_date <= pub_date < today_local_date:
                filtered.append(a)

    return JSONResponse(
        {
            "category": category,
            "range": range,
            "count": len(filtered),
            "articles": [_article_to_dict(a) for a in filtered],
        }
    )


@app.get("/api/health")
async def health():
    return {"status": "ok"}


# Servir frontend estático (debe ir al final para no pisar las rutas /api/*)
app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")
