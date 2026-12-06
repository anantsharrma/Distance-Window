from ..config import ROOM
from ..services.world import initial
from .encoding import encode


class D1Repository:
    """D1 stores the authoritative room. CAS protects simultaneous edits."""

    def __init__(self, db):
        self.db = db

    async def init(self):
        await (
            self.db.prepare(
                "INSERT OR IGNORE INTO world (id,state,version) VALUES (1,?,1)"
            )
            .bind(encode(initial(True)))
            .run()
        )

    async def read(self, code=ROOM, version_only=False):
        sql = (
            "SELECT version FROM world WHERE id=1"
            if version_only
            else "SELECT state,version FROM world WHERE id=1"
        )
        if code == ROOM:
            row = await self.db.prepare(sql).first()
        else:
            columns = "version" if version_only else "state,version"
            row = (
                await self.db.prepare(
                    f"SELECT {columns} FROM account_rooms WHERE code=?"
                )
                .bind(code)
                .first()
            )
        if row is None:
            return None
        return {
            "version": int(row.version),
            **({} if version_only else {"state": str(row.state)}),
        }

    async def cas(self, code, v, s):
        if code != ROOM:
            result = (
                await self.db.prepare(
                    "UPDATE account_rooms SET state=?,version=version+1 WHERE code=? AND version=?"
                )
                .bind(encode(s), code, v)
                .run()
            )
            return int(result.meta.changes) == 1
        r = (
            await self.db.prepare(
                "UPDATE world SET state=?,version=version+1 WHERE id=1 AND version=?"
            )
            .bind(encode(s), v)
            .run()
        )
        return int(r.meta.changes) == 1

    async def account(self, username):
        return (
            await self.db.prepare(
                "SELECT salt,password_hash FROM accounts WHERE username=?"
            )
            .bind(username)
            .first()
        )

    async def add_account(self, username, salt, verifier):
        result = (
            await self.db.prepare("INSERT OR IGNORE INTO accounts VALUES (?,?,?)")
            .bind(username, verifier, salt)
            .run()
        )
        return int(result.meta.changes) == 1

    async def add_session(self, username, digest):
        await (
            self.db.prepare("INSERT INTO sessions VALUES (?,?)")
            .bind(digest, username)
            .run()
        )

    async def end_session(self, digest):
        await self.db.prepare("DELETE FROM sessions WHERE digest=?").bind(digest).run()

    async def session(self, digest):
        return (
            await self.db.prepare(
                "SELECT s.username,m.code,m.slot FROM sessions s LEFT JOIN members m ON m.username=s.username WHERE s.digest=?"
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
        await (
            self.db.prepare(
                "INSERT OR IGNORE INTO members(username,code,slot) SELECT ?,code,1 FROM account_rooms WHERE code=?"
            )
            .bind(username, code)
            .run()
        )
