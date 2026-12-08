"""Send authenticated room-change signals over hibernating WebSockets."""
from urllib.parse import urlsplit

from js import WebSocketPair
from pyodide.ffi import to_js
from starlette.requests import cookie_parser
from workers import DurableObject, Response

from .database.d1 import D1Repository
from .errors import APIError
from .services.accounts import COOKIE, session_digest


async def subscribe(request, env):
    url = urlsplit(request.url)
    if request.headers.get("origin") != f"{url.scheme}://{url.netloc}":
        return Response("Same-origin connection required", status=403)
    token = cookie_parser(request.headers.get("cookie") or "").get(COOKIE, "")
    try:
        digest = session_digest(token)
    except APIError:
        return Response("Please sign in", status=401)
    person = await D1Repository(env.DB).session(digest)
    if person is None or not person.code:
        return Response("Room membership required", status=403)
    room = env.INVITATIONS.getByName(str(person.code))
    return await room.fetch("https://internal/connect", headers={
        "Upgrade": "websocket", "X-Slot": str(int(person.slot)), "X-Session": digest,
        "X-Protocol": "room" if url.path == "/api/room-events" else "invites",
    })


class InvitationRoom(DurableObject):
    async def fetch(self, request):
        slot = request.headers.get("x-slot")
        if slot not in ("0", "1"):
            return Response("Invalid slot", status=400)
        if request.url == "https://internal/connect":
            if len(self.ctx.getWebSockets(slot)) >= 4:
                return Response("Device limit", status=429)
            client, server = WebSocketPair.new().object_values()
            tags = [slot]
            if request.headers.get("x-protocol") == "room":
                tags.append("room")
            self.ctx.acceptWebSocket(server, to_js(tags))
            server.serializeAttachment(request.headers.get("x-session"))
            return Response(None, status=101, web_socket=client)
        if request.url != "https://internal/notify" or request.method != "POST":
            return Response("Unknown operation", status=404)
        # The original endpoint remains usable by earlier installed clients.
        partner = str(1 - int(slot))
        invitation = request.headers.get("x-event") in (None, "interaction")
        version = request.headers.get("x-version") or "0"
        listeners = []
        for ws in self.ctx.getWebSockets():
            tags = list(self.ctx.getTags(ws))
            if "room" in tags:
                listeners.append((ws, "room:" + version))
            elif invitation and partner in tags:
                listeners.append((ws, "invitation"))
        if listeners:
            digests = [ws.deserializeAttachment() for ws, _ in listeners]
            placeholders = ",".join("?" for _ in digests)
            row = await self.env.DB.prepare(
                "SELECT coalesce(group_concat(s.digest), '') AS valid FROM web_sessions s "
                f"JOIN members m ON m.username=s.username WHERE s.digest IN ({placeholders}) "
                "AND s.expires_at>unixepoch() AND m.code=?"
            ).bind(*digests, request.headers.get("x-room")).first()
            valid = set(str(row.valid).split(","))
            for (ws, message), digest in zip(listeners, digests):
                try:
                    if digest in valid:
                        ws.send(message)
                    else:
                        ws.close(1000, "Session ended")
                except Exception:
                    pass  # Disconnected during the membership check.
        return Response(None, status=204)

    async def webSocketMessage(self, ws, message):
        ws.close(1008, "Receive only")

    async def webSocketClose(self, ws, code, reason, was_clean):
        ws.close()

    async def webSocketError(self, ws, error):
        ws.close()
