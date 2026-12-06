from fastapi import APIRouter, Request

from ..config import BUILD
from ..database.provider import cloud, repository
from ..errors import APIError
from ..services import accounts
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
        token = accounts.bearer(req)
        if cloud(req) and action in ("register", "signin"):
            return reply(await accounts.authenticate(repo, d, action == "register"))
        if cloud(req) and action == "session":
            return reply(await accounts.snapshot(repo, await accounts.identity(repo, token)))
        if cloud(req) and action == "logout":
            await repo.end_session(accounts.digest(token))
            return reply({"ok": True})
        if action == "login":
            return reply(await login(req, repo, d))
        if action in ("create", "join"):
            if cloud(req):
                if not token:
                    raise APIError("Sign in to create or join a room", 403)
                return reply(await accounts.pair(repo, token, action, d))

            return reply(enter(action, repo, d))
        if action == "update":
            code, slot = await auth(req, repo)

            return reply(await update(repo, code, slot, d))
        raise APIError("Unknown endpoint", 404)
    except (ValueError, TypeError, KeyError, AttributeError, OverflowError):
        raise APIError("Invalid request or image") from None


@router.get("/api/state")
async def state(req: Request, version: str = ""):
    repo = repository(req)
    code, _ = await auth(req, repo)

    return reply(await read_state(repo, code, version))
