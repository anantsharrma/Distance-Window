from . import letters, packages
import hmac
import json
import secrets

from ..errors import APIError
from .encoding import encode


class SQLiteRepository:
    """Local persistent storage; same API contract as the cloud."""

    def __init__(self):
        import os
        import sqlite3
        from pathlib import Path

        self.path = Path(
            os.getenv(
                "DW_DB_PATH",
                str(Path(__file__).resolve().parents[3] / "worlds.sqlite3"),
            )
        )
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with sqlite3.connect(self.path, timeout=15) as c:
            c.execute(letters.TABLE)
            c.execute(
                "CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY,t0 TEXT NOT NULL,t1 TEXT,state TEXT NOT NULL,version INTEGER NOT NULL)"
            )

            schema = Path(__file__).resolve().parents[3] / "database/room_packages.sql"
            c.executescript(schema.read_text().replace("account_rooms","rooms"))

    def connect(self):
        import sqlite3

        c = sqlite3.connect(self.path, timeout=15)
        c.row_factory = sqlite3.Row
        return c

    async def read(self, code, version_only=False):
        with self.connect() as c:
            row = c.execute(
                ("SELECT version" if version_only else "SELECT state,version")
                + " FROM rooms WHERE code=?",
                (code,),
            ).fetchone()
            return dict(row) if row else None

    async def switch_package(self, code, data):
        with self.connect() as c:
            row = c.execute(packages.SWITCH,packages.arguments(code,data)).fetchone()
            return int(row["version"]) if row else None

    async def cas(self, code, v, encoded_state):
        with self.connect() as c:
            return (
                c.execute(
                    "UPDATE rooms SET state=?,version=version+1 WHERE code=? AND version=?",
                    (encoded_state, code, v),
                ).rowcount
                == 1
            )

    def create(self, s):
        code = secrets.token_hex(5).upper()
        token = secrets.token_urlsafe(32)
        with self.connect() as c:
            c.execute(
                "INSERT INTO rooms VALUES(?,?,?,?,?)", (code, token, None, encode(s), 1)
            )
        return dict(code=code, token=token, slot=0, state=s, version=1)

    def join(self, code, avatar):
        with self.connect() as c:
            c.execute("BEGIN IMMEDIATE")
            row = c.execute("SELECT * FROM rooms WHERE code=?", (code,)).fetchone()
            if not row or row["t1"]:
                raise APIError("Invalid code or room already has two members")
            token = secrets.token_urlsafe(32)
            s = json.loads(row["state"])
            s["avatars"][1].update(avatar)
            v = row["version"] + 1
            c.execute(
                "UPDATE rooms SET t1=?,state=?,version=? WHERE code=?",
                (token, encode(s), v, code),
            )
        return dict(code=code, token=token, slot=1, state=s, version=v)

    def authorize(self, token):
        with self.connect() as c:
            row = c.execute(
                "SELECT code,t0,t1 FROM rooms WHERE t0=? OR t1=?", (token, token)
            ).fetchone()
        if not token or not row:
            raise APIError("Invalid connection token", 401)
        return row["code"], 0 if hmac.compare_digest(row["t0"], token) else 1

    async def letter_part(self, room, sender, letter, part, body=None):
        key = (room, sender, letter, part)
        with self.connect() as connection:
            if body is not None and part == 0:
                connection.execute(letters.prune_drafts("rooms", "code"), (room, sender, letter))
            if body is not None:
                connection.execute(letters.INSERT, (*key, body, part, *key[:3], part-1))
            row = connection.execute(letters.READ, key).fetchone()
            return row["body"] if row else None

    async def published_piece(self, room, sender, letter, part):
        sql = letters.read_published("rooms", "code")
        with self.connect() as connection:
            row = connection.execute(sql, (room, sender, letter, part)).fetchone()
            return row["body"] if row else None
