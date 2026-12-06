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
        row = await self.db.prepare(sql).first()
        if row is None:
            return None
        return {
            "version": int(row.version),
            **({} if version_only else {"state": str(row.state)}),
        }

    async def cas(self, code, v, s):
        r = (
            await self.db.prepare(
                "UPDATE world SET state=?,version=version+1 WHERE id=1 AND version=?"
            )
            .bind(encode(s), v)
            .run()
        )
        return int(r.meta.changes) == 1
