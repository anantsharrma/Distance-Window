import json
import math
import re
import time

from ..database.encoding import encode
from ..database.packages import require_visit
from ..errors import APIError


async def handle(repo, room, slot, action, data):
    letter = data.get("id")
    part = data.get("part")
    if not isinstance(letter, str) or not re.fullmatch(r"[a-f0-9]{32}", letter):
        raise APIError("Invalid letter")
    if type(part) is not int or not 0 <= part < 2**53:
        raise APIError("Invalid letter part")
    if action == "letter-part":
        body = data.get("body")
        if not isinstance(body, str) or not 1 <= len(body.encode()) <= 32768:
            raise APIError("Invalid letter part size")
        if body != await repo.letter_part(room, slot, letter, part, body):
            raise APIError("Letter draft changed or a part is missing", 409)
        return {"saved": part}, None

    if action == "letter-read":
        sender = data.get("sender")
        if type(sender) is not int or sender not in (0, 1):
            raise APIError("Invalid sender")
        body = await repo.published_piece(room, sender, letter, part)
        if body is None:
            raise APIError("Letter unavailable", 404)
        return {"body": body}, None

    for _ in range(5):
        row = await repo.read(room)
        state = json.loads(row["state"])
        require_visit(state,data)
        letters = state.setdefault("letters", [])
        existing = next(
            (
                item
                for item in letters
                if item["sender"] == slot and item["id"] == letter
            ),
            None,
        )
        if existing:
            return existing, None
        x, z, y = (data.get(k) for k in ("x", "z", "y"))
        living = state.get("package") == "living"
        nook = living and state.get("decor", {}).get("livingLayout") == "Window nook"
        right = 8.85 if living and not nook else 3.85
        back = -6.85 if nook else -3.85
        if (
            not all(type(v) in (int, float) and math.isfinite(v) for v in (x, z, y))
            or not (-3.85 <= x <= right and back <= z <= 3.85)
            or (nook and z < -3.85 and x > 2.30)
            or not 0.01 <= y <= 1.3
        ):
            raise APIError("Choose a spot in the room")
        if any(
            (not living or abs(item["y"] - y) < 0.25)
            and math.hypot(item["x"] - x, item["z"] - z) < 0.38
            for item in letters
        ):
            raise APIError("Another letter is here. Choose a nearby spot.", 409)
        if await repo.letter_part(room, slot, letter, part) is None:
            raise APIError("Finish uploading the letter first", 409)
        item = dict(
            id=letter,
            sender=slot,
            parts=part + 1,
            x=x,
            y=y,
            z=z,
            created=int(time.time() * 1000),
        )
        letters.append(item)
        if await repo.cas(room, row["version"], encode(state)):
            return item, row["version"] + 1
    raise APIError("Both people edited the room. Please retry.", 409)
