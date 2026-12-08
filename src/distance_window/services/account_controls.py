import base64
import hmac
import re
import secrets

from ..database import account_controls as store
from ..errors import APIError
from . import accounts


async def issue(repo, username, session, verifier):
    raw = base64.b32encode(secrets.token_bytes(20)).decode()
    saved = await store.save_code(repo.db,username,session,verifier,accounts.digest(raw))
    if not saved:
        raise APIError("Account changed. Sign in again.",409)
    return "-".join(raw[i:i+4] for i in range(0,len(raw),4))


async def reset(repo,data):
    username = str(data.get("username","")).strip().lower()
    raw = str(data.get("recoveryCode","")).replace("-","").replace(" ","").upper()
    if not re.fullmatch("[A-Z2-7]{32}",raw) or not re.fullmatch("[a-z0-9_]{3,32}",username):
        raise APIError("Incorrect username or recovery code",400)
    password = data.get("newPassword")
    accounts.check_password_rules(password)
    salt = secrets.token_hex(16)
    verifier = await accounts.password_hash(password,salt)
    if not await store.reset(repo.db,username,accounts.digest(raw),salt,verifier):
        raise APIError("Incorrect username or recovery code",400)
    return {"ok": True}


async def manage(repo,token,member,action,data):
    person = await accounts.identity(repo,token)
    if member != person.username:
        raise APIError("Sign in again",401)
    password = data.get("currentPassword")
    if not isinstance(password,str) or not 1<=len(password)<=128:
        raise APIError("Enter your current password",400)
    record = await repo.account(person.username)
    if not record or not hmac.compare_digest(await accounts.password_hash(password,record.salt),record.password_hash):
        raise APIError("Incorrect current password",403)
    session = accounts.session_digest(token)
    if action=="recovery-code":
        return {"recoveryCode":await issue(repo,person.username,session,record.password_hash)},None
    if data.get("confirmation")!="DELETE" or "room" not in data or data["room"]!=person.code:
        raise APIError("Confirmation or room changed. Reopen settings.",409)
    if action=="delete-room" and (not person.code or person.slot!=0):
        raise APIError("Only the room creator can delete this room",403)
    if not await store.erase(repo.db,person,session,record.password_hash,action=="delete-room"):
        raise APIError("Account or room changed. Reopen settings.",409)
    return {"ok":True},person
