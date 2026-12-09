import hashlib
import hmac
import json
import re
import secrets
import time

from ..database.provider import cloud
from ..errors import APIError
from .world import initial
from .characters import starter


async def password_hash(password, salt):
    # Workers provide accelerated PBKDF2 through Web Crypto.
    try:
        from js import Uint8Array, crypto
        from pyodide.ffi import to_js
    except ImportError:
        return hashlib.pbkdf2_hmac(
            "sha256", password.encode(), bytes.fromhex(salt), 100_000
        ).hex()
    from js import Object

    raw = Uint8Array.new(to_js(list(password.encode())))
    key = await crypto.subtle.importKey(
        "raw", raw, "PBKDF2", False, to_js(["deriveBits"])
    )
    params = to_js(
        {
            "name": "PBKDF2",
            "hash": "SHA-256",
            "iterations": 100_000,
            "salt": Uint8Array.new(to_js(list(bytes.fromhex(salt)))),
        },
        dict_converter=Object.fromEntries,
    )
    bits = await crypto.subtle.deriveBits(params, key, 256)
    return bytes(Uint8Array.new(bits).to_py()).hex()


COOKIE = "__Host-dw-session"
SESSION_SECONDS = 30 * 86400


def bearer(req):
    if cloud(req):
        return req.cookies.get(COOKIE, "")
    return req.headers.get("Authorization", "").removeprefix("Bearer ")


def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


def session_digest(token):
    if not re.fullmatch(r"dw2_[A-Za-z0-9_-]{43}", token):
        raise APIError("Please sign in", 401)
    return digest(token)


async def identity(repo, token):
    person = await repo.session(session_digest(token))
    if person is None:
        raise APIError("Please sign in again", 401)
    return person


async def snapshot(repo, person):
    result = {"username": person.username, "code": person.code, "emailVerified":bool(person.email_verified)}
    if person.code:
        row = await repo.read(person.code)
        if not row:
            return {"username": person.username,"code":None}
        result.update(
            slot=int(person.slot),
            state=json.loads(row["state"]),
            version=row["version"],
        )
    return result


def check_password_rules(password):
    if not (isinstance(password,str) and 12<=len(password)<=128 and re.search("[a-z]",password)
            and re.search("[A-Z]",password) and re.search("[0-9]",password)):
        raise APIError("Use 12–128 characters with an uppercase letter, a lowercase letter, and a number")


async def authenticate(repo, data, register):
    username = data.get("username")
    password = data.get("password")
    username = username.strip().lower() if isinstance(username, str) else ""
    if not register and "@" in username and len(username)<=254:
        from ..database.email import owner
        match = await owner(repo.db,username)
        username = match.username if match else ""
    elif not re.fullmatch("[a-z0-9_]{3,32}", username):
        raise APIError("Use 3–32 letters, numbers, or underscores for your username")
    if not isinstance(password, str) or not 1 <= len(password) <= 128:
        raise APIError("Enter a password of up to 128 characters")
    if register:
        check_password_rules(password)
        look = starter(data.get("characterType"))
        salt = secrets.token_hex(16)
        verifier = await password_hash(password, salt)
        if not await repo.add_account(username, salt, verifier, look):
            raise APIError("Username unavailable", 409)
    else:
        account = await repo.account(username)
        verifier = await password_hash(password, account.salt if account else "00" * 16)
        if not account or not hmac.compare_digest(verifier, account.password_hash):
            raise APIError("Incorrect username or password", 401)
    token = "dw2_" + secrets.token_urlsafe(32)
    if not await repo.add_session(username, digest(token), int(time.time()) + SESSION_SECONDS, verifier):
        raise APIError("Account changed. Sign in again.",401)
    result = {"token": token, **await snapshot(repo, await identity(repo, token))}
    if register:
        from .account_controls import issue
        result["recoveryCode"] = await issue(repo,username,digest(token),verifier)
    return result


async def pair(repo, token, action, data):
    person = await identity(repo, token)
    code = str(data.get("code", "")).strip().upper()
    joined = False
    if not person.code:
        if action == "create":
            state = initial()
            state["avatars"][0]["name"] = person.username[:24]
            await repo.create_room(person.username, secrets.token_hex(6).upper(), state)
        else:
            joined = await repo.join_room(person.username, code)
        person = await identity(repo, token)
    if not person.code or (action == "join" and person.code != code):
        raise APIError("Invalid pair code, room full, or account already paired", 409)
    return await snapshot(repo, person), joined
