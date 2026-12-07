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
        "keepsakes.js",
        "letter-style.css",
        "manifest.webmanifest",
        "sw.js",
        "icon.svg",
        "icon-192.png",
        "icon-512.png",
    }:
        return reply({"error": "Not found"}, 404)
    return FileResponse(
        Path(__file__).resolve().parents[3] / "public" / path, headers=HEADERS
    )
