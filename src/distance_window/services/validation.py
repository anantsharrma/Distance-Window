import base64
import binascii
import re
import time

from ..errors import APIError
from .activities import BEDROOM_SOLO, LIVING_SOLO

ACT = BEDROOM_SOLO | LIVING_SOLO

STICKER_KINDS = {
    "Heart",
    "Cherries",
    "Moon & stars",
    "Flower",
    "Sparkles",
    "Text",
    "Custom image",
}


def photo_data(data):
    if data is None:
        return None
    if (
        not isinstance(data, str)
        or len(data) > 95000
        or not data.startswith("data:image/jpeg;base64,")
    ):
        raise ValueError("Invalid photo format or size")
    try:
        b = base64.b64decode(data.split(",", 1)[1], validate=True)
    except (ValueError, binascii.Error):
        raise ValueError("Invalid photo")
    if not b.startswith(b"\xff\xd8\xff") or not b.endswith(b"\xff\xd9"):
        raise ValueError("Invalid JPEG photo")
    return data


def sticker_patch(v):
    if not isinstance(v, dict) or v.get("kind") not in STICKER_KINDS:
        raise ValueError("Invalid sticker")
    kind = v["kind"]
    color = v.get("color")
    size = v.get("size")
    text = str(v.get("text", ""))[:24]
    if (
        not isinstance(color, str)
        or not re.fullmatch(r"#[0-9a-fA-F]{6}", color)
        or size not in (0.65, 1, 1.25)
    ):
        raise ValueError("Invalid sticker settings")
    data = None
    if kind == "Custom image":
        data = v.get("data")
        if (
            not isinstance(data, str)
            or len(data) > 95000
            or not data.startswith(
                ("data:image/webp;base64,", "data:image/png;base64,")
            )
        ):
            raise ValueError("Choose a smaller PNG/WebP sticker")
        try:
            b = base64.b64decode(data.split(",", 1)[1], validate=True)
        except (ValueError, binascii.Error):
            raise ValueError("Invalid sticker image")
        if (
            data.startswith("data:image/png")
            and not b.startswith(b"\x89PNG\r\n\x1a\n")
            or data.startswith("data:image/webp")
            and not (b.startswith(b"RIFF") and b[8:12] == b"WEBP")
        ):
            raise ValueError("Invalid sticker image")
    if kind == "Text" and not text.strip():
        raise ValueError("Sticker text is empty")
    return dict(kind=kind, color=color, size=size, text=text, data=data)


def book_patch(v):
    if (
        not isinstance(v, dict)
        or not isinstance(v.get("title"), str)
        or not v["title"].strip()
        or not isinstance(v.get("color"), str)
        or not re.fullmatch(r"#[0-9a-fA-F]{6}", v["color"])
    ):
        raise ValueError("Invalid book")
    return dict(
        title=v["title"].strip()[:48],
        author=str(v.get("author", ""))[:40],
        color=v["color"],
    )


FURNISHINGS = {
    "nightSky": ("Milky Way", "Crescent moon", "Constellations"),
    "loftFlowers": ("Wisteria", "Wild roses", "Green ivy", "None"),
    "quilt": ("Sea glass", "Dusty rose", "Blue dusk"),
    "lanterns": ("Amber glass", "Blush glass", "Moonstone"),
    "curtainPosition": ('Open', 'Half open', 'Closed'),
    "curtainFabric": ('Sage linen', 'Rose velvet', 'Lavender gingham'),
    "curtainTrim": ('Gold piping', 'Pearl fringe', 'Plain hem'),
    "livingLayout": ("Kitchen wing", "Window nook"),
    "wallPattern": ('Botanical sprigs', 'Pinstripes', 'Starlight', 'Plain'),

    "sofaFriend": ("Sleepy cat", "Honey bear", "Rose rabbit", "None"),
    "pillows": ("Classic pair", "Cloud cushions", "Daisy cushions", "None"),
    "television": ("Moonlit castle", "Sunset hills", "Off"),
    "kitchen": ("Sage", "Ivory", "Blueberry"),
    "bedFriend": ("None", "Honey bear", "Rose rabbit"),
    "shelfPlant": ("Trailing ivy", "Flowering vine", "None"),
    "tableSnack": ("Biscuits", "Strawberries", "Macarons", "None"),
    "tableCup": ("Coffee", "Matcha", "Hot chocolate", "None"),
    "fairyLights": ("Warm white", "Lavender", "Peach and mint", "None"),
}


def decor_patch(data):
    out = {}
    if not isinstance(data, dict):
        return out
    for k, v in data.items():
        if (
            k in ("wallColor", "floorColor", "sofaColor", "ceilingColor")
            and isinstance(v, str)
            and re.fullmatch(r"#[0-9a-fA-F]{6}", v)
        ):
            out[k] = v
        elif k in FURNISHINGS and v in FURNISHINGS[k]:
            out[k] = v
        elif k == "floorMaterial" and v in ("Oak", "Walnut", "Tile", "Carpet"):
            out[k] = v
    return out


def avatar_patch(data):
    out = {}
    for k, v in data.items():
        if (
            k in ("skin", "hair", "shirt", "pants", "eyes")
            and isinstance(v, str)
            and re.fullmatch(r"#[0-9a-fA-F]{6}", v)
        ):
            out[k] = v
        elif k == "name" and isinstance(v, str):
            out[k] = v[:24] or "Partner"
        elif k == "custom" and isinstance(v, str):
            out[k] = v[:40]
        elif k == "style" and v in ("Short", "Long", "Curly", "Bun", "Layered", "Ponytail",
                                     "Tousled", "Quiff", "Waves", "Blunt bob", "Loose bun"):
            out[k] = v
        elif k == "characterType" and v in ("Female", "Male"):
            out[k] = v
        elif k == "build" and v in ("Balanced", "Lean", "Fat", "Petite", "Voluptuous", "Curvy", "Athletic", "Muscular"):
            out[k] = v
        elif k == "stature" and v in ("Petite", "Medium", "Tall"):
            out[k] = v
        elif k == "bottoms" and v in ("Straight jeans", "Baggy denim", "Parachute cargos",
                                       "Balloon sweats", "Wide pleats", "Slim trousers"):
            out[k] = v
        elif k == "outfit" and v in ("Pullover", "Fitted tee", "Academy jacket",
                                      "Flight jacket", "Hoodie", "Cloud cardigan", "Weekend suit"):
            out[k] = v
        elif k == "activity" and isinstance(v, str) and v in ACT:
            out[k] = v
        elif k == "availability" and v in ("Free to talk", "Busy", "Quiet time"):
            out[k] = v
        elif k == "glasses" and isinstance(v, bool):
            out[k] = v
        elif k == "until" and isinstance(v, (int, float)):
            out[k] = max(0, min(int(v), int(time.time() * 1000) + 86400000))
    return out


def require_dict(v):
    if not isinstance(v, dict):
        raise APIError("Invalid request")
    return v


def short(v, n):
    return v[:n] if isinstance(v, str) else ""
