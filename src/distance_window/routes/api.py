from fastapi import APIRouter, Request

from ..config import BUILD
from ..database.provider import cloud, repository
from ..errors import APIError
from ..services.auth import auth, login
from ..services.rooms import enter, read_state, update
from .http import parse, reply

router = APIRouter()


@router.get("/api/health")
async def health():
    return reply({"ok": True, "build": BUILD, "backend": "FastAPI"})


@router.get("/api/config")
async def config(req: Request):
    return reply(
        {"cloud": cloud(req), "build": BUILD, "backend": "FastAPI", "sync": "polling"}
    )


@router.post("/api/{action}")
async def post(action: str, req: Request):
    try:
        d = await parse(req)
        repo = repository(req)
        if action == "login":
            return reply(await login(req, repo, d))
        if action in ("create", "join"):
            if cloud(req):
                raise APIError("Use private cloud sign-in", 403)

            return reply(enter(action, repo, d))
        if action == "update":
            code, slot = auth(req, repo)

            return reply(await update(repo, code, slot, d))
        raise APIError("Unknown endpoint", 404)
    except (ValueError, TypeError, KeyError, AttributeError, OverflowError):
        raise APIError("Invalid request or image") from None


@router.get("/api/state")
async def state(req: Request, version: str = ""):
    repo = repository(req)
    code, _ = auth(req, repo)

    return reply(await read_state(repo, code, version))
