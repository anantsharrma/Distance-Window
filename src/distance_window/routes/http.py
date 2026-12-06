import json

from fastapi.responses import JSONResponse

from ..config import HEADERS, MAX_BODY
from ..errors import APIError
from ..services.validation import require_dict


def reply(data, status=200):
    return JSONResponse(data, status_code=status, headers=HEADERS)


async def parse(req):
    if int(req.headers.get("content-length", "0")) > MAX_BODY:
        raise APIError("Request too large", 413)
    parts = []
    n = 0
    async for chunk in req.stream():
        n += len(chunk)
        if n > MAX_BODY:
            raise APIError("Request too large", 413)
        parts.append(chunk)
    return require_dict(json.loads(b"".join(parts)))


async def api_error(req, exc):
    return reply({"error": exc.message}, exc.status)


async def unexpected(req, exc):
    return reply(
        {"error": "Server unavailable. Check database setup or free quota."}, 503
    )
