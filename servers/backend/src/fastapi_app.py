from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from .runtime import settings
from .db import init_db
from .routes import attendance, auth_logs, backups, events, exports, misc, students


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

    @application.exception_handler(StarletteHTTPException)
    async def http_exception_handler(request: Request, exc: StarletteHTTPException) -> JSONResponse:
        detail = exc.detail if isinstance(exc.detail, str) else "Request failed"
        return JSONResponse(status_code=exc.status_code, content={"success": False, "error": detail})

    @application.exception_handler(RequestValidationError)
    async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
        return JSONResponse(status_code=422, content={"success": False, "error": "Invalid request"})

    application.include_router(students.router)
    application.include_router(attendance.router)
    application.include_router(auth_logs.router)
    application.include_router(backups.router)
    application.include_router(exports.router)
    application.include_router(misc.router)
    application.include_router(events.router)

    @application.get("/api/health")
    def health() -> dict[str, object]:
        return {"success": True, "status": "ok"}

    return application


app = create_app()
