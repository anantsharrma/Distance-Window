if __package__:
    from .distance_window.application import app
else:
    from distance_window.application import app

try:
    from workers import asgi

    Default = asgi.entrypoint(app)
except ImportError:
    # Normal CPython/Uvicorn for local development.
    pass
