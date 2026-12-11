from . import letters, packages
from .encoding import encode


class D1Repository:
    """D1 stores the authoritative room. CAS protects simultaneous edits."""

    def __init__(self, db):
        self.db = db

    async def read(self, code, version_only=False):
        columns = "version" if version_only else "state,version"
        row = await self.db.prepare(
            f"SELECT {columns} FROM account_rooms WHERE code=?"
        ).bind(code).first()
        if row is None:
            return None
        return {
            "version": int(row.version),
            **({} if version_only else {"state": str(row.state)}),
        }

    async def poll_session(self, digest, version, expected_member):
        # A stale tab must never receive the current cookie owner's room.
        return await self.db.prepare("""
            SELECT m.code, r.version,
                   CASE WHEN CAST(r.version AS TEXT) <> ? THEN r.state END AS state
            FROM web_sessions AS s
            LEFT JOIN members AS m ON m.username = s.username
            LEFT JOIN account_rooms AS r ON r.code = m.code
            WHERE s.digest = ? AND s.expires_at > unixepoch()
              AND (? = 1 OR s.username = ?)
        """).bind(version, digest, int(expected_member is None), expected_member or "").first()

    async def switch_package(self, code, data):
        row = await self.db.prepare(packages.SWITCH).bind(*packages.arguments(code,data)).first()
        return int(row.version) if row else None

    async def cas(self, code, v, encoded_state):
        result = await self.db.prepare(
            "UPDATE account_rooms SET state=?,version=version+1 WHERE code=? AND version=?"
        ).bind(encoded_state, code, v).run()
        return int(result.meta.changes) == 1

    async def account(self, username):
        return (
            await self.db.prepare(
                "SELECT salt,password_hash FROM accounts WHERE username=?"
            )
            .bind(username)
            .first()
        )

    async def add_account(self, username, salt, verifier, starter=None):
        if starter is None:
            result = await self.db.prepare(
                "INSERT OR IGNORE INTO accounts(username,salt,password_hash) VALUES (?,?,?)"
            ).bind(username,salt,verifier).run()
            return int(result.meta.changes) == 1
        # The view's insert trigger records both rows in one SQLite statement.
        # SQLite reports zero changed rows for a view; only the winning salt matches.
        await self.db.prepare("INSERT INTO signup_with_character VALUES (?,?,?,?)").bind(
            username,salt,verifier,encode(starter)
        ).run()
        return await self.db.prepare("SELECT 1 AS ok FROM accounts WHERE username=? AND salt=?").bind(
            username,salt
        ).first() is not None

    async def add_session(self, username, digest, expires_at, verifier):
        await self.db.prepare("DELETE FROM web_sessions WHERE expires_at <= unixepoch()").run()
        result = await self.db.prepare(
            "INSERT INTO web_sessions(digest,username,expires_at) SELECT ?,username,? FROM accounts WHERE username=? AND password_hash=?"
        ).bind(digest,expires_at,username,verifier).run()
        return bool(result.meta.changes)

    async def end_session(self, digest):
        await self.db.prepare("DELETE FROM web_sessions WHERE digest=?").bind(digest).run()

    async def session(self, digest):
        return (
            await self.db.prepare(
                "SELECT s.username,m.code,m.slot,EXISTS(SELECT 1 FROM verified_emails e WHERE e.username=s.username) AS email_verified FROM web_sessions s LEFT JOIN members m ON m.username=s.username WHERE s.digest=? AND s.expires_at > unixepoch()"
            )
            .bind(digest)
            .first()
        )

    async def create_room(self, username, code, state):
        await (
            self.db.prepare(
                "INSERT INTO account_rooms(code,owner,state) SELECT ?,?,? WHERE NOT EXISTS "
                "(SELECT 1 FROM members WHERE username=?)"
            )
            .bind(code, username, encode(state), username)
            .run()
        )

    async def join_room(self, username, code):
        result = await (
            self.db.prepare(
                "INSERT OR IGNORE INTO members(username,code,slot) SELECT ?,code,1 FROM account_rooms WHERE code=?"
            )
            .bind(username, code)
            .run()
        )
        return int(result.meta.changes) > 0

    async def letter_part(self, room, sender, letter, part, body=None):
        key = (room, sender, letter, part)
        if body is not None and part == 0:
            await self.db.prepare(letters.prune_drafts("account_rooms", "code")).bind(room, sender, letter).run()
        if body is not None:
            result = await self.db.prepare(letters.INSERT).bind(*key, body, part, *key[:3], part-1).run()
            if int(result.meta.changes) == 1:
                return body
        row = await self.db.prepare(letters.READ).bind(*key).first()
        return str(row.body) if row is not None else None

    async def published_piece(self, room, sender, letter, part):
        sql = letters.read_published("account_rooms", "code")
        row = await self.db.prepare(sql).bind(room, sender, letter, part).first()
        return str(row.body) if row is not None else None
