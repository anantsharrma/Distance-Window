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

    class Default(asgi.entrypoint(app)):
        async def fetch(self, request):
            if (request.headers.get("upgrade") or "").lower() == "websocket":
                if urlsplit(request.url).path in ("/api/room-events","/api/invitations"):
                    return await subscribe(request, self.env)
                from workers import Response
                return Response("Not found", status=404)
            return await super().fetch(request)
