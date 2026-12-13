import copy
import time

from ..errors import APIError
from .activities import allowed, duration
from .characters import update_appearance
from .validation import (
    avatar_patch,
    book_patch,
    decor_patch,
    photo_data,
    require_dict,
    short,
    sticker_patch,
)

ROOM_LIGHTS = {
    "apartment": ("main", "desk", "reading", "bedside", "ladder", "fairy"),
    "attic": ("main", "desk", "reading", "bedside", "lantern", "fairy", "roof", "shelf"),
    "living": ("main", "reading", "sofa", "gallery", "dining", "kitchen",
               "steps", "stairs", "fairy", "arch", "garland"),
}
# Earlier attic saves had one switch for the pair of lanterns and one for three strands.
LIGHT_DEFAULTS = {"lantern": "bedside", "roof": "fairy", "shelf": "fairy"}


def update_lights(state, patch):
    """Merge individual switches without overwriting edits to other fixtures."""
    if "lights" in patch:
        switches = require_dict(patch["lights"])
        keys = ROOM_LIGHTS[state.get("package", "apartment")]
        if ("lamp" in patch or not switches or
                any(key not in keys or not isinstance(value, bool)
                    for key, value in switches.items())):
            raise APIError("Choose a valid light for this floor")
        old = state.get("lights", {})
        lights = {key: old.get(key, old.get(LIGHT_DEFAULTS.get(key), state.get("lamp", True)))
                  for key in keys}
        lights.update(switches)
        state["lights"] = lights
        state["lamp"] = any(lights.values())
    elif isinstance(patch.get("lamp"), bool):
        # A legacy master switch always resets the entire group.
        state["lamp"] = patch["lamp"]
        state.pop("lights", None)


BASE = [
    dict(
        name="You",
        skin="#dca17e",
        hair="#42312f",
        shirt="#779eac",
        pants="#514b69",
        style="Short",
        glasses=False,
        activity="Studying",
        availability="Quiet time",
        custom="",
        until=0,
    ),
    dict(
        name="Partner",
        skin="#e7b394",
        hair="#513839",
        shirt="#c58b9f",
        pants="#625070",
        style="Long",
        glasses=False,
        activity="Listening to music",
        availability="Free to talk",
        custom="",
        until=0,
    ),
]

KINDS = {"Cherry", "Flower", "Still Here", "Note", "Coffee"}
FRAMES = {"sofa", "little", "desk", "gallery1", "gallery2", "gallery3"}
STICKERS = {"accent", "bed", "cabinet", "door"}


def initial():
    s = dict(
        avatars=copy.deepcopy(BASE),
        gifts=[],
        photos={},
        stickers={},
        books={},
        theme="Night",
        lamp=True,
        interaction=None,
        decor={},
    )
    return s


def apply(s, d, slot):
    op = d.get("type")
    now = int(time.time() * 1000)
    if op == "avatar":
        patch = require_dict(d.get("patch"))
        if "activity" in patch and not allowed(s, patch["activity"]):
            raise APIError("Choose an activity available on this floor")
        update_appearance(s["avatars"][slot], avatar_patch(patch))
    elif op == "gift":
        g = require_dict(d.get("gift"))
        kind = g.get("kind")
        spot = g.get("spot")
        surfaces = (("Windowsill", "Coffee table", "Counter") if s.get("package") == "living"
                    else ("Windowsill", "Desk", "Bedside"))
        gid = short(g.get("id"), 40)
        if (
            kind not in KINDS
            or spot not in surfaces
            or not gid
        ):
            raise APIError("Invalid gift")
        if not any(x["id"] == gid for x in s["gifts"]):
            if len(s["gifts"]) >= 60:
                raise APIError("Room is full")
            s["gifts"].append(
                {
                    "id": gid,
                    "kind": kind,
                    "spot": spot,
                    "from": slot,
                    "message": short(g.get("message"), 220),
                    "created": now,
                }
            )
    elif op == "remove":
        s["gifts"] = [g for g in s["gifts"] if g["id"] != d.get("id")]
    elif op == "photo":
        f = d.get("frame")
        if f not in FRAMES:
            raise APIError("Unknown photo frame")
        data = photo_data(d.get("data"))
        photos = s.setdefault("photos", {})
        if data is None:
            photos.pop(f, None)
        else:
            photos[f] = data
    elif op in ("sticker", "book"):
        f = d.get("slotId")
        value = d.get("value")
        if not isinstance(f, str) or (
            f not in STICKERS
            if op == "sticker"
            else f not in {str(i) for i in range(24)}
        ):
            raise APIError("Invalid slot")
        items = s.setdefault("stickers" if op == "sticker" else "books", {})
        if value is None:
            items.pop(f, None)
        else:
            items[f] = (sticker_patch if op == "sticker" else book_patch)(value)
    elif op == "settings":
        p = require_dict(d.get("patch"))
        if p.get("theme") in ("Auto", "Morning", "Day", "Evening", "Night"):
            s["theme"] = p["theme"]
        update_lights(s, p)
        if "decor" in p:
            decor = decor_patch(p["decor"])
            if isinstance(p["decor"], dict) and "livingLayout" in p["decor"]:
                if s.get("package") != "living" or "livingLayout" not in decor:
                    raise APIError("Choose a living room layout downstairs")
            s.setdefault("decor", {}).update(decor)
    elif op == "interaction":
        x = d.get("value")
        old = s.get("interaction")
        if x is None:
            if "expectedId" in d and (not old or old["id"] != d["expectedId"]
                                      or old["status"] != d.get("expectedStatus")):
                raise APIError("This invitation has already changed", 409)
            s["interaction"] = None
        elif (
            isinstance(x, dict)
            and x.get("status") == "pending"
            and allowed(s, x.get("kind"), together=True)
            and short(x.get("id"), 40)
            and (
                not old
                or old.get("status") == "accepted"
                and old.get("until", 0) <= now
            )
        ):
            s["interaction"] = {
                "id": short(x["id"], 40),
                "kind": x["kind"],
                "status": "pending",
                "until": 0,
                "from": slot,
            }
        elif (
            isinstance(x, dict)
            and x.get("status") == "accepted"
            and old
            and old["status"] == "pending"
            and allowed(s, old["kind"], together=True)
            and old["from"] != slot
            and old["id"] == x.get("id")
        ):
            old.update(
                status="accepted", started=now, until=now + duration(old["kind"])
            )
        else:
            raise APIError("Invalid invitation")
    else:
        raise APIError("Unknown action")
    return s
