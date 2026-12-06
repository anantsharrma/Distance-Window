from fastapi import FastAPI

from .config import BUILD
from .errors import APIError
from .routes import api, assets
from .routes.http import api_error, unexpected

app = FastAPI(
    title="The Distance Window",
    version=BUILD,
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)

app.add_exception_handler(APIError, api_error)
app.add_exception_handler(Exception, unexpected)
app.include_router(api.router)
app.include_router(assets.router)
