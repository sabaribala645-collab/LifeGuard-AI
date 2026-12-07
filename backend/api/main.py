"""LifeGuard HTTP application. Run migrations before starting a server or worker."""
import os
from functools import lru_cache
from pathlib import Path
from uuid import uuid4
from urllib.parse import urlsplit

from alembic.config import Config
from alembic.script import ScriptDirectory

from fastapi import FastAPI
from fastapi.responses import JSONResponse
from sqlalchemy import text

from . import auth
from .core import engine


class RequestBoundary:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        headers = dict(scope["headers"])
        request_id = str(uuid4()).encode()
        method = scope["method"]
        if method not in {"GET", "HEAD", "OPTIONS"}:
            origin = headers.get(b"origin", b"").decode("latin1")
            site = headers.get(b"sec-fetch-site", b"").decode("latin1")
            allowed = os.getenv("APP_ORIGIN", "").rstrip("/")
            same_host = urlsplit(origin).netloc.lower() == headers.get(b"host", b"").decode("latin1").lower()
            if (site == "cross-site" or (origin and origin != allowed and not same_host and site != "same-origin")):
                return await JSONResponse({"detail": "Cross-origin request denied"}, 403)(scope, receive, send)
        cap = 12 * 1024 * 1024
        try:
            length = int(headers.get(b"content-length", b"0"))
        except ValueError:
            return await JSONResponse({"detail": "Invalid content length"}, 400)(scope, receive, send)
        if length > cap:
            return await JSONResponse({"detail": "Request exceeds 12 MiB"}, 413)(scope, receive, send)
        # Bound requests without a Content-Length before multipart parsing or endpoint mutation.
        if method in {"POST", "PUT", "PATCH", "DELETE"} and b"content-length" not in headers:
            body = bytearray()
            while True:
                packet = await receive()
                if packet["type"] != "http.request":
                    return
                body.extend(packet.get("body", b""))
                if len(body) > cap:
                    return await JSONResponse({"detail": "Request exceeds 12 MiB"}, 413)(scope, receive, send)
                if not packet.get("more_body"):
                    break
            original_receive = receive
            replay = True

            async def buffered_receive():
                nonlocal replay
                if replay:
                    replay = False
                    return {"type": "http.request", "body": bytes(body), "more_body": False}
                return await original_receive()
            receive = buffered_receive

        async def with_security_headers(message):
            if message["type"] == "http.response.start":
                message["headers"] = list(message["headers"]) + [
                    (b"x-request-id", request_id), (b"cache-control", b"no-store"), (b"x-content-type-options", b"nosniff"),
                    (b"referrer-policy", b"no-referrer"), (b"x-frame-options", b"SAMEORIGIN"),
                ]
            await send(message)
        return await self.app(scope, receive, with_security_headers)


app = FastAPI(title="LifeGuard AI", version="1.0.0", docs_url="/api/docs", redoc_url=None, openapi_url="/api/openapi.json")
app.add_middleware(RequestBoundary)


@app.get("/api/v1/health")
@app.get("/api/health", include_in_schema=False)
def health():
    return {"status": "ok"}


@lru_cache(maxsize=1)
def schema_head():
    config = Config()
    config.set_main_option("script_location", str(Path(__file__).resolve().parents[2] / "database" / "migrations"))
    return ScriptDirectory.from_config(config).get_current_head()


@app.get("/api/v1/ready")
@app.get("/api/ready", include_in_schema=False)
def ready():
    try:
        with engine.connect() as connection:
            revision = connection.execute(text("SELECT version_num FROM alembic_version")).scalar_one()
            if revision != schema_head():
                return JSONResponse({"status": "migration required"}, 503)
    except Exception:
        return JSONResponse({"status": "database unavailable or unmigrated"}, 503)
    return {"status": "ready"}


def mount(router):
    app.include_router(router, prefix="/api/v1")
    app.include_router(router, prefix="/api", include_in_schema=False)


mount(auth.router)

from . import engine as domain, vault
mount(domain.router)
mount(vault.router)

from . import assistant
mount(assistant.router)

from . import onboarding
mount(onboarding.router)

from . import care
mount(care.router)

from . import scenarios
mount(scenarios.router)
