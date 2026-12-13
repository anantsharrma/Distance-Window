"""Switch the active world in place, retaining the current avatars and pair membership."""
from secrets import token_hex

from .encoding import encode
from ..errors import APIError

SWITCH = """
UPDATE active_package_switch SET version=version+1,
    state=json_set(coalesce((SELECT a.state FROM room_package_archives a
                             WHERE a.room=active_package_switch.code AND a.package=?),?),
                   '$.package',?,'$.visit',?,'$.avatars',json_extract(state,'$.avatars'),
                   '$.interaction',null)
WHERE code=? AND coalesce(json_extract(state,'$.visit'),'')=?
      AND ((coalesce(json_extract(state,'$.package'),'apartment')='apartment')
           <> (?='apartment'))
RETURNING version
"""


def arguments(code, data):
    target = data.get("target")
    if target not in ("living","apartment","attic") or not isinstance(data.get("visit",""),str):
        raise APIError("Choose a room package")
    fresh = dict(gifts=[],photos={},stickers={},books={},letters=[],decor={},theme="Night",lamp=True)
    return target,encode(fresh),target,token_hex(12),code,data.get("visit",""),target


def require_visit(state, data):
    if state.get("visit","") != data.get("visit",""):
        raise APIError("Your partner switched rooms. Reopen the current room before editing.",409)
