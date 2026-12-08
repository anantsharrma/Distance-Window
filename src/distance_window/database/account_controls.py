"""Single-statement mutations. Cleanup triggers run in the same transaction."""
async def save_code(db, username, session, verifier, digest):
    result = await db.prepare("""
        INSERT INTO recovery_codes(username,digest)
        SELECT a.username,? FROM accounts a JOIN web_sessions s ON s.username=a.username
        WHERE s.digest=? AND s.expires_at>unixepoch() AND a.username=? AND a.password_hash=?
        ON CONFLICT(username) DO UPDATE SET digest=excluded.digest
    """).bind(digest,session,username,verifier).run()
    return bool(result.meta.changes)


async def reset(db, username, code_digest, salt, verifier):
    result = await db.prepare("""
        UPDATE accounts SET salt=?,password_hash=? WHERE username=?
        AND EXISTS (SELECT 1 FROM recovery_codes WHERE username=accounts.username AND digest=?)
    """).bind(salt,verifier,username,code_digest).run()
    return bool(result.meta.changes)


async def erase(db, person, session, verifier, room_only):
    # Recheck session, current password and the confirmed room at mutation time.
    if room_only:
        result = await db.prepare("""
            DELETE FROM account_rooms WHERE code=? AND owner=? AND EXISTS (
                SELECT 1 FROM web_sessions s JOIN accounts a ON a.username=s.username
                WHERE a.username=account_rooms.owner AND a.password_hash=? AND s.digest=? AND s.expires_at>unixepoch())
        """).bind(person.code,person.username,verifier,session).run()
    else:
        result = await db.prepare("""
            DELETE FROM accounts WHERE username=? AND password_hash=?
            AND coalesce((SELECT code FROM members WHERE username=accounts.username),'')=?
            AND EXISTS (SELECT 1 FROM web_sessions WHERE username=accounts.username AND digest=? AND expires_at>unixepoch())
        """).bind(person.username,verifier,person.code or "",session).run()
    return bool(result.meta.changes)
