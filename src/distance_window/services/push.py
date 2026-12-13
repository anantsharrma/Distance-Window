"""Partner-only Web Push with RFC 8291 message encryption and RFC 8292 VAPID."""
import asyncio
import base64
import json
import re
import secrets
import time
from urllib.parse import urlsplit

from ..errors import APIError


def encode(data):
    return base64.urlsafe_b64encode(data).decode().rstrip("=")


def decode(value, size):
    if not isinstance(value, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,100}", value):
        raise APIError("Invalid browser subscription", 400)
    raw = base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))
    if len(raw) != size:
        raise APIError("Invalid browser subscription", 400)
    return raw


def public_key(jwk):
    key = json.loads(jwk)
    return encode(b"\x04" + decode(key["x"],32) + decode(key["y"],32))


def validate(data):
    endpoint = data.get("endpoint")
    if not isinstance(endpoint, str) or not 1 <= len(endpoint) <= 2048:
        raise APIError("Invalid push endpoint", 400)
    url = urlsplit(endpoint)
    host = url.hostname or ""
    supported = host in {"fcm.googleapis.com", "updates.push.services.mozilla.com",
                         "push.services.mozilla.com", "web.push.apple.com"} or host.endswith(
        (".push.apple.com", ".notify.windows.com", ".push.services.mozilla.com"))
    if not supported or url.scheme != "https" or url.netloc != host or not url.path.strip("/") or url.fragment:
        raise APIError("Unsupported browser push service", 400)
    keys = data.get("keys") or {}
    if not isinstance(keys, dict) or decode(keys.get("p256dh"), 65)[0] != 4:
        raise APIError("Invalid browser public key", 400)
    decode(keys.get("auth"), 16)
    return endpoint, keys["p256dh"], keys["auth"]


def notification(op, before, state, slot):
    avatar = state["avatars"][slot]
    if op == "interaction":
        invite = state.get("interaction") or {}
        if invite.get("status") == "pending" and invite["from"] == slot:
            body = (f"{avatar['name']} sent you a private invitation."
                    if invite["kind"].startswith("Make out ")
                    else f"{avatar['name']} invited you to {invite['kind']}.")
            return {"title": "A together invitation", "body": body,
                    "target": "together", "tag": "invitation"}
    if op == "avatar" and before != (avatar["activity"], avatar.get("custom", "") if avatar["activity"] == "Custom" else ""):
        activity = avatar["activity"]
        if activity == "Missing you":
            body = f"{avatar['name']} misses you ♥"
        elif activity in ("Custom", "Private"):
            body = f"{avatar['name']} changed their activity."
        else:
            body = f"{avatar['name']} is now {activity.lower()}."
        return {"title": "Your shared room", "body": body, "target": "room", "tag": "activity"}
    return None


async def device(db, session, data):
    if data.get("enabled") is False:
        await db.prepare("DELETE FROM push_devices WHERE session=?").bind(session).run()
        return
    endpoint, key, auth = validate(data)
    # A new sign-in on this browser may reuse its own endpoint.
    result = await db.prepare("""
        INSERT OR REPLACE INTO push_devices(session,endpoint,public_key,auth_key)
        SELECT ?,?,?,? WHERE EXISTS (SELECT 1 FROM push_devices WHERE session=? OR endpoint=?)
        OR (SELECT count(*) FROM web_sessions s JOIN push_devices d ON d.session=s.digest
            WHERE s.username=(SELECT username FROM web_sessions WHERE digest=?)
            AND s.expires_at>unixepoch()) < 4
    """).bind(session, endpoint, key, auth, session, endpoint, session).run()
    if not int(result.meta.changes):
        raise APIError("Four devices already receive alerts. Turn off alerts on another device first.", 409)


async def renew(db,session,data):
    previous = data.get("previous")
    if not isinstance(previous,str) or len(previous)>2048:
        raise APIError("Missing previous subscription",400)
    endpoint,key,auth = validate(data)
    # An opt-out, sign-out or account switch wins over a late browser renewal.
    await db.prepare("UPDATE OR IGNORE push_devices SET endpoint=?,public_key=?,auth_key=? "
                     "WHERE session=? AND endpoint=?").bind(endpoint,key,auth,session,previous).run()


def js_object(value):
    from js import Object
    from pyodide.ffi import to_js
    return to_js(value, dict_converter=Object.fromEntries)


def array(raw):
    from js import Uint8Array
    return Uint8Array.new(js_object(list(raw)))


def binary(value):
    from js import Uint8Array
    return bytes(Uint8Array.new(value).to_py())


async def derive(secret, salt, info, size):
    from js import crypto
    key = await crypto.subtle.importKey("raw", array(secret), "HKDF", False, js_object(["deriveBits"]))
    params = js_object({"name":"HKDF", "hash":"SHA-256", "salt":array(salt), "info":array(info)})
    return binary(await crypto.subtle.deriveBits(params, key, size * 8))


async def encrypt(message, receiver, auth):
    from js import crypto
    subtle = crypto.subtle
    curve = js_object({"name":"ECDH", "namedCurve":"P-256"})
    ephemeral = await subtle.generateKey(curve, True, js_object(["deriveBits"]))
    server = binary(await subtle.exportKey("raw", ephemeral.publicKey))
    client = await subtle.importKey("raw", array(receiver), curve, False, js_object([]))
    secret = binary(await subtle.deriveBits(js_object({"name":"ECDH", "public":client}), ephemeral.privateKey, 256))
    ikm = await derive(secret, auth, b"WebPush: info\0" + receiver + server, 32)
    salt = secrets.token_bytes(16)
    cek = await derive(ikm, salt, b"Content-Encoding: aes128gcm\0", 16)
    nonce = await derive(ikm, salt, b"Content-Encoding: nonce\0", 12)
    key = await subtle.importKey("raw", array(cek), "AES-GCM", False, js_object(["encrypt"]))
    cipher = await subtle.encrypt(js_object({"name":"AES-GCM", "iv":array(nonce)}), key, array(message+b"\x02"))
    return salt + (4096).to_bytes(4,"big") + bytes([len(server)]) + server + binary(cipher)


_tokens = {}


async def authorization(jwk, origin):
    from js import crypto
    now = int(time.time())
    if origin in _tokens and _tokens[origin][0] > now:
        return _tokens[origin][1]
    private = json.loads(jwk)
    key = await crypto.subtle.importKey("jwk", js_object(private), js_object({"name":"ECDSA","namedCurve":"P-256"}),
                                        False, js_object(["sign"]))
    claims = {"sub":"https://github.com/anantsharrma/Distance-Window", "aud":origin, "exp":now+3600}
    token = encode(b'{"typ":"JWT","alg":"ES256"}')+"."+encode(json.dumps(claims).encode())
    sig = await crypto.subtle.sign(js_object({"name":"ECDSA","hash":"SHA-256"}), key, array(token.encode()))
    raw_key = b"\x04"+decode(private["x"],32)+decode(private["y"],32)
    header = "vapid t="+token+"."+encode(binary(sig))+", k="+encode(raw_key)
    if len(_tokens)>=24:
        _tokens.clear()
    _tokens[origin] = now+3300, header
    return header


async def send(env, row, event):
    from workers import fetch
    origin = "https://" + urlsplit(row.endpoint).netloc
    body = await encrypt(json.dumps(event, ensure_ascii=False).encode(), decode(row.public_key,65), decode(row.auth_key,16))
    response = await fetch(row.endpoint, method="POST", redirect="manual", body=array(body),
        headers={"Authorization":await authorization(str(env.PUSH_PRIVATE_JWK),origin),
                 "TTL":"1800", "Urgency":"high", "Content-Encoding":"aes128gcm",
                 "Content-Type":"application/octet-stream", "Topic":event["tag"]})
    if response.status in (404,410):
        await env.DB.prepare("DELETE FROM push_devices WHERE session=? AND endpoint=?").bind(row.session,row.endpoint).run()
    elif not 200 <= response.status < 300:
        print("Push service returned",response.status)
    return response.status


async def test_device(env, session):
    row = await env.DB.prepare("SELECT * FROM push_devices WHERE session=?").bind(session).first()
    if not row:
        raise APIError("Register notifications on this phone first.",409)
    status = await send(env,row,{"title":"Your window is open","body":"Phone notifications are working on this device.",
                                 "target":"room","tag":"test"})
    if status in (404,410):
        raise APIError("This phone subscription expired. Enable notifications again.",410)
    if not 200<=status<300:
        raise APIError(f"The phone push service declined this test (HTTP {status}).",502)


async def notify(env, code, slot, event):
    result = await env.DB.prepare(
        "SELECT d.* FROM members m JOIN web_sessions s ON s.username=m.username "
        "JOIN push_devices d ON d.session=s.digest WHERE m.code=? AND m.slot=? AND s.expires_at>unixepoch() "
        "ORDER BY s.expires_at DESC LIMIT 4").bind(code, 1-slot).all()
    results = await asyncio.gather(*(send(env,row,event) for row in result.results),return_exceptions=True)
    if any(isinstance(value,Exception) for value in results):
        print("Partner push delivery failed")
