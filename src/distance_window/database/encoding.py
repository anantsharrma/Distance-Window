import json

from ..config import MAX_STATE
from ..errors import APIError


def encode(s):
    data = json.dumps(s, ensure_ascii=False, separators=(",", ":"))
    if len(data.encode("utf-8")) > MAX_STATE:
        raise APIError("Room storage limit reached")
    return data
