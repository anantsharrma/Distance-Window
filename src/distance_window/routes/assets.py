import re

from fastapi import APIRouter, Request
from fastapi.responses import FileResponse

from ..config import HEADERS
from ..database.provider import cloud
from .http import reply

router = APIRouter()


@router.get("/{path:path}")
async def assets(path: str, req: Request):
    # Cloudflare handles public assets before invoking the Worker. Local server uses an allowlist.
    if cloud(req):
        return reply({"error": "Not found"}, 404)
    from pathlib import Path

    path = path or "index.html"
    if path not in {
        "index.html",
        "letters.js",
        "controls.css",
        "controls.js",
        "characters.js",
        "keepsakes.js",
        "letter-style.css",
        "manifest.webmanifest",
        "sw.js",
        "icon.svg", "favicon.ico",
        "previews/kitchen-wing.jpg", "previews/window-nook.jpg",
        "icons/moon-window-180.png", "icons/moon-window-192.png",
        "icons/moon-window-512.png", "icons/moon-window-maskable.png",
        "window-180.png",
        "icon-192.png",
        "icon-512.png",
    } and not re.fullmatch(r"static/(?:(?:letters|keepsakes|characters|controls)\.[0-9a-f]{20}\.js|(?:letter-style|controls)\.[0-9a-f]{20}\.css)", path):
        return reply({"error": "Not found"}, 404)
    file = Path(__file__).resolve().parents[3] / "public" / path
    if not file.is_file():
        return reply({"error": "Not found"}, 404)
    return FileResponse(file, headers=HEADERS)
