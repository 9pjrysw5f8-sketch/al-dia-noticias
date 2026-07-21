"""
Descarga y parseo de feeds RSS, con caché en memoria por fuente.
"""
import asyncio
import hashlib
import logging
import re
import time
from dataclasses import dataclass, field
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from typing import Optional

import feedparser
import httpx

from sources import BIAS_LABELS, SOURCES

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("fetcher")

CACHE_TTL_SECONDS = 15 * 60  # 15 minutos
FETCH_TIMEOUT_SECONDS = 10
MAX_ITEMS_PER_SOURCE = 40

_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
    )
}

_IMG_TAG_RE = re.compile(r'<img[^>]+src="([^"]+)"', re.IGNORECASE)


@dataclass
class Article:
    id: str
    title: str
    link: str
    source: str
    category: str
    published: Optional[datetime]
    thumbnail: Optional[str]
    bias: Optional[str] = None
    bias_label: Optional[str] = None
    summary: str = ""


@dataclass
class _CacheEntry:
    fetched_at: float
    articles: list = field(default_factory=list)


_cache: dict[str, _CacheEntry] = {}
_cache_lock = asyncio.Lock()


def _parse_published(entry) -> Optional[datetime]:
    for key in ("published", "updated", "created", "pubDate"):
        val = entry.get(key)
        if not val:
            continue
        try:
            dt = parsedate_to_datetime(val)
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            return dt.astimezone(timezone.utc)
        except Exception:
            pass
    for key in ("published_parsed", "updated_parsed"):
        val = entry.get(key)
        if val:
            try:
                return datetime(*val[:6], tzinfo=timezone.utc)
            except Exception:
                pass
    return None


def _extract_thumbnail(entry) -> Optional[str]:
    media_content = entry.get("media_content") or []
    for m in media_content:
        url = m.get("url")
        if url:
            return url

    media_thumb = entry.get("media_thumbnail") or []
    for m in media_thumb:
        url = m.get("url")
        if url:
            return url

    for enc in entry.get("links", []) or []:
        if enc.get("rel") == "enclosure" and str(enc.get("type", "")).startswith("image"):
            if enc.get("href"):
                return enc["href"]

    for field_name in ("summary", "content"):
        val = entry.get(field_name)
        if isinstance(val, list) and val:
            val = val[0].get("value", "")
        if isinstance(val, str):
            match = _IMG_TAG_RE.search(val)
            if match:
                return match.group(1)

    return None


def _clean_summary(entry) -> str:
    raw = entry.get("summary", "") or ""
    text = re.sub(r"<[^>]+>", " ", raw)
    text = re.sub(r"\s+", " ", text).strip()
    return text[:280]


async def _fetch_one(client: httpx.AsyncClient, category: str, source: dict) -> list[Article]:
    url = source["url"]
    name = source["name"]
    bias = source.get("bias")
    bias_label = BIAS_LABELS.get(bias) if bias else None

    try:
        resp = await client.get(url, headers=_HEADERS, timeout=FETCH_TIMEOUT_SECONDS, follow_redirects=True)
        resp.raise_for_status()
        content = resp.content
    except Exception as exc:
        logger.warning("Fallo al descargar %s (%s): %s", name, url, exc)
        return []

    try:
        parsed = feedparser.parse(content)
    except Exception as exc:
        logger.warning("Fallo al parsear %s: %s", name, exc)
        return []

    articles = []
    for entry in parsed.entries[:MAX_ITEMS_PER_SOURCE]:
        link = entry.get("link") or ""
        title = entry.get("title") or ""
        if not link or not title:
            continue
        uid = hashlib.sha1(link.encode("utf-8")).hexdigest()
        articles.append(
            Article(
                id=uid,
                title=title.strip(),
                link=link,
                source=name,
                category=category,
                published=_parse_published(entry),
                thumbnail=_extract_thumbnail(entry),
                bias=bias,
                bias_label=bias_label,
                summary=_clean_summary(entry),
            )
        )
    return articles


async def _fetch_category_fresh(category: str) -> list[Article]:
    sources = SOURCES.get(category, [])
    async with httpx.AsyncClient(http2=False) as client:
        results = await asyncio.gather(
            *[_fetch_one(client, category, s) for s in sources],
            return_exceptions=False,
        )
    articles: list[Article] = []
    seen_ids = set()
    for group in results:
        for art in group:
            if art.id in seen_ids:
                continue
            seen_ids.add(art.id)
            articles.append(art)

    articles.sort(key=lambda a: a.published or datetime.min.replace(tzinfo=timezone.utc), reverse=True)
    return articles


async def get_category_articles(category: str, force_refresh: bool = False) -> list[Article]:
    async with _cache_lock:
        entry = _cache.get(category)
        is_fresh = entry is not None and (time.time() - entry.fetched_at) < CACHE_TTL_SECONDS

    if is_fresh and not force_refresh:
        return entry.articles

    articles = await _fetch_category_fresh(category)

    async with _cache_lock:
        existing = _cache.get(category)
        if articles or existing is None:
            _cache[category] = _CacheEntry(fetched_at=time.time(), articles=articles)
        else:
            # si la descarga falló por completo, mantenemos lo último bueno
            existing.fetched_at = time.time()
            articles = existing.articles

    return articles


async def warm_all_categories():
    for category in SOURCES.keys():
        try:
            await get_category_articles(category)
            logger.info("Cache calentada para %s", category)
        except Exception as exc:
            logger.warning("Error calentando %s: %s", category, exc)
