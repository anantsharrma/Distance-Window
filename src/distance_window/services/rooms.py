import json

from ..database.encoding import encode
from ..database.packages import require_visit
from ..errors import APIError
from .validation import avatar_patch, decor_patch, require_dict, short
from .push import notification
from .world import apply, initial


def enter(action, repo, d):
    av = avatar_patch(require_dict(d.get("avatar", {})))
    if action == "create":
        s = initial()
        s["avatars"][0].update(av)
        s["decor"] = decor_patch(d.get("decor", {}))
        return repo.create(s)
    return repo.join(short(d.get("code"), 40).strip().upper(), av)


async def update(repo, code, slot, d):
    if d.get("type")=="package":
        version = await repo.switch_package(code,d)
        if version is None:
            raise APIError("Room already switched. Refreshing the current room.",409)
        return version, True, None
    for _ in range(5):
        row = await repo.read(code)
        if not row:
            raise APIError("Please sign in again", 401)
        s = json.loads(row["state"])
        require_visit(s,d)
        actor = s["avatars"][slot]
        before = actor["activity"], actor.get("custom", "") if actor["activity"] == "Custom" else ""
        s = apply(s, d, slot)
        encoded = encode(s)
        if encoded == row["state"]:
            return row["version"], False, None
        if await repo.cas(code, row["version"], encoded):
            return row["version"] + 1, True, notification(d.get("type"), before, s, slot)
    raise APIError("Both people edited at once; please retry", 409)


async def read_state(repo, code, version):
    row = await repo.read(code, True)
    if not row:
        raise APIError("Please sign in again", 401)
    if str(row["version"]) == version:
        return row
    row = await repo.read(code)
    return dict(state=json.loads(row["state"]), version=row["version"])
