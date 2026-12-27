from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .db import init_db


def create_app() -> FastAPI:
    settings.ensure_directories()
    init_db()
    application = FastAPI(title="LeadGen API", version="0.2.0")
    application.add_middleware(
        CORSMiddleware,
        allow_origins=["*"] if "*" in settings.cors_origins else settings.cors_origins,
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @application.get("/api/health")
    def health() -> dict[str, object]:
        return {"success": True, "status": "ok"}

    return application


app = create_app()
