if __package__:
    from .distance_window.application import app
else:
    from distance_window.application import app

try:
    from workers import asgi
except ImportError:
    pass  # Normal CPython/Uvicorn for local development.
else:
    from urllib.parse import urlsplit
    from distance_window.live import InvitationRoom, subscribe

    from distance_window.services import support
    from workers import Response

    class Default(asgi.entrypoint(app)):
        async def scheduled(self, controller, *args):
            await support.flush(self.env)

        async def fetch(self, request):
            if (request.headers.get("upgrade") or "").lower() == "websocket":
                if urlsplit(request.url).path in ("/api/room-events","/api/invitations"):
                    try:
                        return await subscribe(request, self.env)
                    except Exception:
                        await support.incident(self.env.DB,"socket")
                        return Response("Reconnect later", status=503)
                return Response("Not found", status=404)
            return await super().fetch(request)
