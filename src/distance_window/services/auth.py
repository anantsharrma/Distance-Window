from .accounts import identity
import hashlib
import hmac
import json

from ..config import ROOM
from ..database.provider import cloud
from ..errors import APIError


def token_for(k):
    return hashlib.sha256(("distance-window-session-v1:" + k).encode()).hexdigest()


def keys_for(req):
    env = req.scope["env"]
    keys = [getattr(env, "DW_MAULIK_KEY", None), getattr(env, "DW_HEMAKSHI_KEY", None)]
    if any(not isinstance(k, str) or len(k) < 32 for k in keys) or keys[0] == keys[1]:
        raise APIError("Set two distinct private account keys before signing in", 503)
    return keys


async def auth(req, repo):
    token = req.headers.get("Authorization", "").removeprefix("Bearer ")
    if not token or len(token) > 128:
        raise APIError("Invalid connection token", 401)
    if cloud(req):
        if token.startswith("dw_"):
            person = await identity(repo, token)
            if not person.code:
                raise APIError("Create or join a room first", 403)
            return person.code, int(person.slot)
        if len(token) != 64 or not getattr(req.scope["env"], "DW_MAULIK_KEY", None):
            raise APIError("Invalid connection token", 401)
        for i, k in enumerate(keys_for(req)):
            if hmac.compare_digest(token.encode(), token_for(k).encode()):
                return ROOM, i
        raise APIError("Invalid connection token", 401)
    return repo.authorize(token)


async def login(req, repo, d):
    if not cloud(req):
        raise APIError("Cloud accounts not enabled")
    slot = d.get("slot")
    key = d.get("key")
    keys = keys_for(req)
    if (
        type(slot) is not int
        or slot not in (0, 1)
        or not isinstance(key, str)
        or len(key) > 256
        or not hmac.compare_digest(key.encode(), keys[slot].encode())
    ):
        raise APIError("Incorrect account or access key", 401)
    await repo.init()
    row = await repo.read()
    return dict(
        code=ROOM,
        token=token_for(keys[slot]),
        slot=slot,
        state=json.loads(row["state"]),
        version=row["version"],
    )
