from __future__ import annotations

import asyncio
import time

from fastapi import APIRouter, Query, Request

from ..config import settings
from ..services import auth, events

router = APIRouter(prefix="/api", tags=["events"])


def _is_authenticated(request: Request) -> bool:
    header = request.headers.get("authorization", "")
    if not header.lower().startswith("bearer "):
        return False
    token = header.split(" ", 1)[1].strip()
    return bool(token) and auth.verify_token(token) is not None


@router.get("/events/poll")
async def poll_events(
    request: Request,
    since: int = Query(default=0),
    timeout: float | None = Query(default=None),
) -> dict[str, object]:
    since_id = max(0, int(since or 0))
    wait_seconds = settings.poll_timeout_seconds if timeout is None else timeout
    wait_seconds = max(0.0, min(float(wait_seconds), 60.0))
    connection_id = events.register_connection(_is_authenticated(request))
    try:
        immediate = events.events_since(since_id)
        if immediate:
            return {"success": True, "events": immediate}
        if wait_seconds <= 0:
            return {"success": True, "events": []}
        deadline = asyncio.get_running_loop().time() + wait_seconds
        interval = max(0.02, min(float(settings.poll_interval_seconds), wait_seconds))
        while True:
            remaining = deadline - asyncio.get_running_loop().time()
            if remaining <= 0:
                return {"success": True, "events": []}
            if await request.is_disconnected():
                return {"success": True, "events": []}
            await asyncio.sleep(min(interval, remaining))
            available = events.events_since(since_id)
            if available:
                return {"success": True, "events": available}
    finally:
        events.unregister_connection(connection_id)
