"""Verified email registration and one-time password recovery."""
import base64
import hmac
import json
import re
import secrets

from ..database import email as store
from ..errors import APIError
from . import accounts

LOGO = "https://distance-window.anantsharrma.workers.dev/icons/moon-window-192.png"


def available(env):
    return bool(getattr(env, "RESEND_API_KEY", "") and getattr(env, "EMAIL_FROM", ""))


def address(value):
    value = value.strip().lower() if isinstance(value, str) else ""
    if len(value)>254 or not re.fullmatch(r"[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+", value):
        raise APIError("Enter a valid email address.")
    return value


def message(purpose, code):
    verify = purpose == "verify"
    title = "A little welcome from your window" if verify else "A little help getting home"
    instruction = ("Enter this code in Distance Window to verify your email address."
                   if verify else "Enter this code in Distance Window to choose a new password.")
    subject = "Verify your Distance Window email" if verify else "Your Distance Window recovery code"
    note = "The code expires in 15 minutes. If you didn’t request it, you can ignore this email."
    html = f"""<!doctype html><html lang="en"><body style="margin:0;background:#ede6f3;color:#302447;font:16px/1.6 Georgia,serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" style="max-width:460px;background:#fffaf5;border-radius:22px" cellpadding="0" cellspacing="0">
<tr><td align="center" style="background:#332657;border-radius:22px 22px 0 0;padding:24px;color:#f8ddab">
<img src="{LOGO}" width="80" height="80" alt="The Distance Window" style="display:block;border-radius:18px">
<p style="margin:12px 0 0;letter-spacing:2px">✦ &nbsp; Distance Window &nbsp; ✦</p></td></tr>
<tr><td align="center" style="padding:12px 22px 26px"><h1 style="font-size:24px">{title}</h1>
<p>{instruction}</p><p style="background:#eee4f5;border-radius:12px;padding:14px 5px;color:#452756;font:bold 19px monospace">{code}</p>
<p style="font:14px/1.5 Arial,sans-serif;color:#635871">{note}</p></td></tr></table></td></tr></table></body></html>"""
    return {"subject":subject, "html":html, "text":f"{instruction}\n\n{code}\n\n{note}"}


async def deliver(env, recipient, payload):
    from workers import fetch
    response = await fetch("https://api.resend.com/emails", method="POST", redirect="error",
        headers={"Authorization":"Bearer "+str(env.RESEND_API_KEY),"Content-Type":"application/json"},
        body=json.dumps({"from":str(env.EMAIL_FROM),"to":[recipient],**payload}))
    return 200 <= response.status < 300


async def request_code(env, repo, data, purpose, token="", *, fresh_signup=False):
    recipient = address(data.get("email"))
    if not available(env):
        raise APIError("Email delivery is awaiting sender setup. You can still use a saved recovery code.",503)
    session = ""
    if purpose=="verify":
        person = await accounts.identity(repo,token)
        username,session = person.username,accounts.session_digest(token)
        if not fresh_signup:
            record = await repo.account(username)
            pwd = data.get("password")
            if not isinstance(pwd,str) or not 1<=len(pwd)<=128 or not hmac.compare_digest(
                    await accounts.password_hash(pwd,record.salt),record.password_hash):
                raise APIError("Enter your current password to attach an email.",403)
    else:
        match = await store.owner(repo.db,recipient)
        if not match:
            return
        username = match.username
    raw = base64.b32encode(secrets.token_bytes(10)).decode()
    digest = accounts.digest(raw)
    if not await store.challenge(repo.db,username,purpose,recipient,digest,session):
        if purpose=="verify":
            raise APIError("Wait a minute before resending, or check whether an address is already linked.",409)
        return
    try:
        if not await store.reserve(repo.db,accounts.digest(recipient),6) or not await store.reserve(repo.db,"all",90):
            raise APIError("Daily email limit reached. Try later or use your saved recovery code.",429)
        await repo.db.prepare("DELETE FROM email_send_budget WHERE day<unixepoch()/86400").run()
        formatted = "-".join(raw[i:i+4] for i in range(0,len(raw),4))
        if not await deliver(env,recipient,message(purpose,formatted)):
            raise APIError("The email provider could not accept the message. Try later.",503)
    except Exception:
        await repo.db.prepare("DELETE FROM email_challenges WHERE digest=?").bind(digest).run()
        if purpose=="verify":
            raise APIError("Email could not be sent. Try later or use your saved recovery code.",503) from None
        # Public password recovery always gives the same reply, including on delivery failures.
        print("Recovery email delivery unavailable")


async def redeem(repo, data, purpose, token=""):
    raw = str(data.get("code","")).upper().replace("-","").replace(" ","")
    if not re.fullmatch("[A-Z2-7]{16}",raw):
        raise APIError("Enter the 16-character code from your email.")
    digest = accounts.digest(raw)
    if purpose=="verify":
        person = await accounts.identity(repo,token)
        await store.verify(repo.db,person.username,accounts.session_digest(token),digest)
    else:
        password=data.get("newPassword")
        accounts.check_password_rules(password)
        salt=secrets.token_hex(16)
        await store.reset(repo.db,digest,salt,await accounts.password_hash(password,salt))
