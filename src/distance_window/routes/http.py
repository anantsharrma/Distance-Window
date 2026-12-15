import json

from fastapi.responses import JSONResponse

from ..config import HEADERS, MAX_BODY
from ..errors import APIError
from ..services.validation import require_dict


def reply(data, status=200):
    return JSONResponse(data, status_code=status, headers=HEADERS)


async def parse(req, maximum=MAX_BODY):
    if int(req.headers.get("content-length", "0")) > maximum:
        raise APIError("Request too large", 413)
    parts = []
    n = 0
    async for chunk in req.stream():
        n += len(chunk)
        if n > maximum:
            raise APIError("Request too large", 413)
        parts.append(chunk)
    return require_dict(json.loads(b"".join(parts)))


async def api_error(req, exc):
    return reply({"error": exc.message}, exc.status)


async def unexpected(req, exc):
    from ..services.support import incident
    env = req.scope.get("env")
    if env is not None:
        await incident(env.DB, "server")
    return reply({"error": "Temporarily unavailable. Please reconnect and try again."}, 503)
