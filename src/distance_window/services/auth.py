from ..database.provider import cloud
from ..errors import APIError
from .accounts import bearer, identity


async def auth(req, repo):
    token = bearer(req)
    if not token or len(token) > 128:
        raise APIError("Invalid connection token", 401)
    if cloud(req):
        person = await identity(repo, token)
        if req.headers.get("x-dw-member", person.username) != person.username:
            raise APIError("Sign in again", 401)
        if not person.code:
            raise APIError("Create or join a room first", 403)
        if req.headers.get("x-dw-room", person.code) != person.code:
            raise APIError("Room changed",409)
        return person.code, int(person.slot)
    return repo.authorize(token)
