"""Private support outbox and coarse, deduplicated incident signals."""
import hashlib
import html
import json
import re
import time

from ..database.email import reserve
from ..errors import APIError
from .email import LOGO

TOPICS = ("Account", "Room", "Characters", "Activities", "Letters", "Notifications", "Other")
INCIDENTS = {"graphics", "startup", "browser", "server", "socket"}
OWNER_SHA256 = "2590c43f801dae8ed60cf58cebf6c533f9efe240c1da71ce24308b845998b8ab"


def configured(env):
    address = str(getattr(env, "REPORT_TO", "")).strip().lower()
    return bool(getattr(env, "REPORT_RESEND_KEY", "") and
                hashlib.sha256(address.encode()).hexdigest() == OWNER_SHA256)


async def incident(db, kind, release="worker"):
    """One signal per category per hour, never include raw errors or user data."""
    if kind not in INCIDENTS:
        return
    try:
        await db.prepare("""
            INSERT OR IGNORE INTO support_queue(id,kind,detail,release)
            VALUES(?,?,'',?)
        """).bind(f"{kind}-{int(time.time())//3600}", kind, release).run()
    except Exception:
        print("Incident storage unavailable")


async def submit(env, data, ip, automatic=False):
    kind = data.get("kind")
    release = data.get("release")
    if not isinstance(release, str) or not re.fullmatch("[a-f0-9]{20}|source", release):
        raise APIError("Invalid build")
    if automatic:
        if kind not in ("graphics", "startup", "browser"):
            raise APIError("Unknown incident")
        await incident(env.DB, kind, release)
        return {"ok": True}
    detail = data.get("detail")
    if kind not in TOPICS or not isinstance(detail, str) or not 10 <= len(detail.strip()) <= 1600:
        raise APIError("Choose a topic and describe the issue in 10–1,600 characters.")
    detail = detail.strip()
    # Client retry IDs are opaque, so a retry after a network timeout cannot send twice.
    nonce = data.get("nonce")
    if not isinstance(nonce, str) or not re.fullmatch("[a-f0-9]{32}", nonce):
        raise APIError("Reopen the report and try again.")
    key = hashlib.sha256((nonce+kind+release+detail).encode()).hexdigest()[:32]
    existing = await env.DB.prepare("SELECT id FROM support_queue WHERE id=?").bind(key).first()
    if not existing:
        day_ip = hashlib.sha256(f"{int(time.time())//86400}:{ip}".encode()).hexdigest()
        if not await reserve(env.DB, "report:"+day_ip, 4) or not await reserve(env.DB, "reports", 32):
            raise APIError("Report limit reached. Please try again tomorrow.", 429)
        await env.DB.prepare("""
            INSERT OR IGNORE INTO support_queue(id,kind,detail,release) VALUES(?,?,?,?)
        """).bind(key, kind, detail, release).run()
    return {"queued": True, "reference": key[:10]}


def message(row):
    report = row.kind in TOPICS
    title = ("Bug report · " if report else "Service alert · ") + row.kind
    detail = row.detail if report or row.kind == "pipeline" else "Check Worker logs and the production health check."
    note = f"Build {row.release} · Reference {row.id[:10]}"
    body = f"""<html><body style="background:#efe8f6;padding:20px;color:#402b49">
    <div style="max-width:500px;margin:auto;background:#fff8ee;border-radius:20px;padding:24px">
    <img src="{LOGO}" alt="Distance Window" width="68" height="68">
    <h2>{html.escape(title)}</h2><p style="white-space:pre-wrap">{html.escape(detail)}</p>
    <small>{html.escape(note)}</small></div></body></html>"""
    return {"subject": "Distance Window · "+title, "html": body, "text": f"{title}\n{detail}\n{note}"}


async def send(env, row):
    from workers import fetch
    data = {**message(row), "from": "Distance Window <onboarding@resend.dev>",
            "to": [str(env.REPORT_TO).strip().lower()]}
    response = await fetch("https://api.resend.com/emails", method="POST", redirect="error",
        headers={"Authorization": "Bearer "+str(env.REPORT_RESEND_KEY),
                 "Content-Type": "application/json", "Idempotency-Key": "dw-"+row.id},
        body=json.dumps(data))
    return 200 <= response.status < 300


async def flush(env):
    db = env.DB
    await db.prepare("DELETE FROM support_queue WHERE created < unixepoch()-30*86400").run()
    await db.prepare("DELETE FROM email_send_budget WHERE day < unixepoch()/86400-1").run()
    if not configured(env):
        return
    # A conditional lease prevents concurrent scheduled calls claiming the same report.
    for _ in range(5):
        row = await db.prepare("""
            UPDATE support_queue SET attempts=attempts+1,due=unixepoch()+900
            WHERE id=(SELECT id FROM support_queue WHERE delivered IS NULL AND due<=unixepoch()
                      ORDER BY due LIMIT 1)
            RETURNING id,kind,detail,release,attempts
        """).first()
        if not row:
            break
        try:
            delivered = await send(env, row)
        except Exception:
            delivered = False
        if delivered:
            await db.prepare("""
                UPDATE support_queue SET delivered=unixepoch(), detail='' WHERE id=?
            """).bind(row.id).run()
        else:
            delay = min(86400, 900 * 2**min(int(row.attempts),7))
            await db.prepare("UPDATE support_queue SET due=unixepoch()+? WHERE id=?").bind(delay,row.id).run()
            print("Support delivery deferred")
            break
