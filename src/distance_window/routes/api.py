import secrets

from fastapi import APIRouter, Request, Response

from ..config import BUILD, HEADERS
from ..database.provider import cloud, repository
from ..errors import APIError
from ..services import accounts, account_controls, letters, push, room_events, email, support
from ..services.auth import auth
from ..services.rooms import enter, read_state, update
from .http import parse, reply

router = APIRouter()


async def check_limit(req, key):
    options = {"key": key}
    try:
        from pyodide.ffi import to_js
        from js import Object
    except ImportError:
        pass
    else:
        options = to_js(options, dict_converter=Object.fromEntries)
    result = await req.scope["env"].AUTH_LIMIT.limit(options)
    if not result.success:
        raise APIError("Too many attempts. Try again in a minute.", 429)


@router.get("/api/health")
async def health(req: Request):
    if cloud(req):
        try:
            row = await req.scope["env"].DB.prepare("""
                SELECT EXISTS(SELECT 1 FROM account_rooms LIMIT 1) AS rooms,
                       EXISTS(SELECT 1 FROM support_queue LIMIT 1) AS reports
            """).first()
            if row is None:
                raise RuntimeError()
        except Exception:
            return reply({"ok": False}, 503)
    return reply({"ok": True, "build": BUILD, "backend": "FastAPI"})


@router.get("/runtime-config.json")  # Local server. Cloudflare serves the built asset.
@router.get("/api/config")
async def config(req: Request):
    return reply(
        {"cloud": cloud(req), "reportSenderConfigured": cloud(req) and support.configured(req.scope["env"]), "emailDeliveryConfigured": cloud(req) and email.available(req.scope["env"]), "build": BUILD, "backend": "FastAPI", "sync": "room-events" if cloud(req) else "polling"}
    )


EMAIL_ACTIONS = {"email-link", "email-verify", "email-forgot", "email-reset"}


@router.get("/api/push-key")
async def push_key(req: Request):
    if not cloud(req) or not getattr(req.scope["env"], "PUSH_PRIVATE_JWK", None):
        raise APIError("Phone notifications unavailable", 503)
    return reply({"key": push.public_key(str(req.scope["env"].PUSH_PRIVATE_JWK))})


@router.post("/api/{action}")
async def post(action: str, req: Request):
    if action not in {"bug-report", "incident", "register", "signin", "session", "logout", "create", "join",
                      "letter-part", "letter-place", "letter-read", "push-device", "push-renew", "push-test", *EMAIL_ACTIONS, "update", "recovery-code", "reset-password", "delete-room", "delete-account"}:
        raise APIError("Unknown endpoint", 404)
    try:
        if req.headers.get("content-type", "").split(";")[0].strip().lower() != "application/json":
            raise APIError("JSON required", 415)
        origin = req.headers.get("origin")
        if (origin and origin != str(req.base_url).rstrip("/")) or req.headers.get("sec-fetch-site") == "cross-site":
            raise APIError("Same-origin requests required", 403)
        if action in ("bug-report", "incident"):
            if not cloud(req):
                raise APIError("Reporting is available on the hosted app.",503)
            if not origin or req.headers.get("x-dw-support") != "1":
                raise APIError("Open the report from the app.",403)
            ip = req.headers.get("cf-connecting-ip","unknown")
            await check_limit(req, action+":"+ip)
            data = await parse(req, maximum=12000)
            return reply(await support.submit(req.scope["env"],data,ip,action=="incident"),202)
        if cloud(req) and action in (*EMAIL_ACTIONS, "push-test", "register", "signin", "join", "reset-password", "recovery-code", "delete-room", "delete-account"):
            key = req.headers.get("cf-connecting-ip", "unknown")
            await check_limit(req, "client:" + key)
        d = await parse(req)
        if cloud(req) and action in ("signin","reset-password"):
            name = d.get("username")
            if isinstance(name, str) and len(name) <= 254:
                await check_limit(req, "account:" + accounts.digest(name.strip().lower()))
        repo = repository(req)
        token = accounts.bearer(req)
        if cloud(req) and action in ("register", "signin"):
            signup_email = ""
            if action=="register":
                login = d.get("username", "")
                email_login = isinstance(login,str) and "@" in login
                if email_login or d.get("email"):
                    signup_email = email.address(login if email_login else d["email"])
                    if not email.available(req.scope["env"]):
                        raise APIError("Email signup is awaiting sender setup. Leave email blank to register with a username.",503)
                    if email_login or not login:
                        # A private email address must never become the avatar's public name.
                        d["username"] = "window_" + secrets.token_hex(5)
                    d["email"] = signup_email
            result = await accounts.authenticate(repo, d, action == "register")
            token = result.pop("token")
            if signup_email:
                try:
                    await email.request_code(req.scope["env"],repo,d,"verify",token,fresh_signup=True)
                    result["verifyEmail"] = True
                except Exception:
                    result["emailNotice"] = "Account created. Email could not be sent. Use Verify email in account settings to retry."
            response = reply(result)
            response.set_cookie(accounts.COOKIE, token, max_age=accounts.SESSION_SECONDS,
                                secure=True, httponly=True, samesite="strict", path="/")
            return response
        if cloud(req) and action in EMAIL_ACTIONS:
            if action in ("email-link","email-forgot"):
                await email.request_code(req.scope["env"],repo,d,"verify" if action=="email-link" else "reset",token)
            else:
                await email.redeem(repo,d,"verify" if action=="email-verify" else "reset",token)
            return reply({"ok":True})
        if cloud(req) and action == "reset-password":
            return reply(await account_controls.reset(repo,d))
        if cloud(req) and action in ("recovery-code","delete-room","delete-account"):
            result, removed = await account_controls.manage(repo,token,req.headers.get("x-dw-member"),action,d)
            if removed and removed.code:
                await room_events.signal(req.scope["env"],removed.code,removed.slot,0,"removed")
            response = reply(result)
            if action == "delete-account":
                response.delete_cookie(accounts.COOKIE,secure=True,httponly=True,samesite="strict")
            return response
        if cloud(req) and action == "session":
            return reply(await accounts.snapshot(repo, await accounts.identity(repo, token)))
        if cloud(req) and action == "logout":
            await repo.end_session(accounts.digest(token))
            response = reply({"ok": True})
            response.delete_cookie(accounts.COOKIE, secure=True, httponly=True, samesite="strict")
            return response
        if action in ("create", "join"):
            if cloud(req):
                if not token:
                    raise APIError("Sign in to create or join a room", 403)
                result, joined = await accounts.pair(repo, token, action, d)
                if joined:
                    await room_events.signal(req.scope["env"], result["code"], result["slot"], result["version"], "join")
                return reply(result)

            return reply(enter(action, repo, d))
        if action in ("letter-part", "letter-place", "letter-read"):
            code, slot = await auth(req, repo)
            if req.headers.get("x-dw-room", code) != code:
                raise APIError("Room changed", 409)
            result, version = await letters.handle(repo, code, slot, action, d)
            if version is not None and cloud(req):
                await room_events.signal(req.scope["env"], code, slot, version, "letter")
            return reply(result)
        if action == "push-test" and cloud(req):
            await auth(req,repo)
            await push.test_device(req.scope["env"], accounts.session_digest(token))
            return reply({"accepted":True})
        if action == "push-renew" and cloud(req):
            await auth(req,repo)
            await push.renew(repo.db, accounts.session_digest(token), d)
            return reply({"ok":True})
        if action == "push-device" and cloud(req):
            await auth(req,repo)
            await push.device(repo.db, accounts.session_digest(token), d)
            return reply({"ok": True})
        if action == "update":
            code, slot = await auth(req, repo)

            version, changed, notice = await update(repo, code, slot, d)
            if changed and cloud(req):
                await room_events.signal(req.scope["env"], code, slot, version, d["type"])
            if notice and cloud(req):
                try:
                    await push.notify(req.scope["env"], code, slot, notice)
                except Exception:
                    print("Partner push unavailable")
            return reply({"version": version})
        raise APIError("Unknown endpoint", 404)
    except (ValueError, TypeError, KeyError, AttributeError, OverflowError):
        raise APIError("Invalid request or image") from None


@router.get("/api/state")
async def state(req: Request, version: str = ""):
    repo = repository(req)
    if cloud(req):
        digest = accounts.session_digest(accounts.bearer(req))
        row = await repo.poll_session(digest, version, req.headers.get("x-dw-member"))
        if row is None:
            raise APIError("Please sign in again", 401)
        if not row.code:
            raise APIError("Create or join a room first", 403)
        if req.headers.get("x-dw-room", row.code) != row.code:
            raise APIError("Room changed",409)
        number = int(row.version)
        if str(number) == version:
            return reply({"version": number})
        # D1 already holds validated JSON. Avoid decoding and encoding every photo.
        payload = '{"version":' + str(number) + ',"state":' + str(row.state) + '}'
        return Response(payload, media_type="application/json", headers=HEADERS)

    code, _ = await auth(req, repo)

    return reply(await read_state(repo, code, version))
