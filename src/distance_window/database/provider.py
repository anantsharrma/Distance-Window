from .d1 import D1Repository
from .sqlite import SQLiteRepository

local_repo = None


def repository(req):
    global local_repo
    env = req.scope.get("env")
    if env is not None:
        return D1Repository(env.DB)
    if local_repo is None:
        local_repo = SQLiteRepository()
    return local_repo


def cloud(req):
    return req.scope.get("env") is not None
