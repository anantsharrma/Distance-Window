"""Single-use email credentials and atomic delivery budgets in D1."""
from ..errors import APIError


async def owner(db, address):
    return await db.prepare("SELECT username FROM verified_emails WHERE address=?").bind(address).first()


async def reserve(db, key, maximum):
    result = await db.prepare("""
        INSERT INTO email_send_budget(day,recipient,sent) VALUES(unixepoch()/86400,?,1)
        ON CONFLICT(day,recipient) DO UPDATE SET sent=sent+1 WHERE sent<?
    """).bind(key,maximum).run()
    return bool(result.meta.changes)


async def challenge(db, username, purpose, address, digest, session):
    # Bind a verification to the still-valid initiating session. Reset mail must
    # match a verified address at issue time and again at redemption time.
    result = await db.prepare("""
        INSERT INTO email_challenges(username,purpose,address,digest,issued)
        SELECT ?,?,?,?,unixepoch() WHERE
          (?='verify' AND EXISTS (SELECT 1 FROM web_sessions WHERE username=? AND digest=? AND expires_at>unixepoch())
           AND NOT EXISTS (SELECT 1 FROM verified_emails WHERE username=? OR address=?))
          OR (?='reset' AND EXISTS (SELECT 1 FROM verified_emails WHERE username=? AND address=?))
        ON CONFLICT(username,purpose) DO UPDATE SET address=excluded.address,
          digest=excluded.digest,issued=excluded.issued WHERE issued<=unixepoch()-60
    """).bind(username,purpose,address,digest,purpose,username,session,username,address,purpose,username,address).run()
    return bool(result.meta.changes)


async def verify(db, username, session, digest):
    result = await db.prepare("""
        INSERT OR IGNORE INTO verified_emails(username,address)
        SELECT username,address FROM email_challenges WHERE username=? AND purpose='verify'
        AND digest=? AND issued>unixepoch()-900 AND EXISTS
        (SELECT 1 FROM web_sessions WHERE digest=? AND username=? AND expires_at>unixepoch())
    """).bind(username,digest,session,username).run()
    if not result.meta.changes:
        raise APIError("Code expired, already used, or incorrect. Request a new one.")


async def reset(db, digest, salt, verifier):
    result = await db.prepare("""
        UPDATE accounts SET salt=?,password_hash=? WHERE username=(
          SELECT c.username FROM email_challenges c JOIN verified_emails v
          ON c.username=v.username AND c.address=v.address WHERE c.digest=? AND c.purpose='reset'
          AND c.issued>unixepoch()-900)
    """).bind(salt,verifier,digest).run()
    if not result.meta.changes:
        raise APIError("Code expired, already used, or incorrect. Request a new one.")
