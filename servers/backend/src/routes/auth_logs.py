from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Body, HTTPException

from ..services import auth, logs
from ._utils import bad_request

router = APIRouter(prefix="/api", tags=["auth"])


@router.post("/auth/login")
def login(payload: dict[str, Any] = Body(...)) -> dict[str, object]:
    result = auth.authenticate(str(payload.get("role") or ""), str(payload.get("password") or ""))
    if result is None:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result


@router.post("/auth/validate")
def validate_auth(payload: dict[str, Any] = Body(...)) -> dict[str, object]:
    token = payload.get("token")
    valid = False
    if token:
        valid = auth.verify_token(str(token)) is not None
    elif payload.get("role") is not None and payload.get("password") is not None:
        valid = auth.verify_role_password(str(payload.get("role")), str(payload.get("password")))
    return {"success": True, "valid": valid}


@router.post("/update-passwords")
def update_passwords(payload: dict[str, Any] = Body(...)) -> dict[str, object]:
    passwords = payload.get("passwords")
    if not isinstance(passwords, dict):
        raise bad_request("passwords must be an object")
    try:
        updated = auth.update_passwords(
            passwords,
            str(payload.get("authorizerRole") or ""),
            str(payload.get("authorizerPassword") or ""),
        )
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))
    return {"success": True, "updated": updated}


@router.get("/action-logs")
def get_action_logs() -> dict[str, object]:
    return {"success": True, "logs": logs.list_action_logs()}


@router.post("/append-action-log")
def append_action_log(payload: dict[str, Any] = Body(...)) -> dict[str, object]:
    action = str(payload.get("action") or "")
    if not action:
        raise bad_request("action is required")
    logs.append_action_log(str(payload.get("timestamp") or ""), action)
    return {"success": True}


@router.post("/clear-action-logs")
def clear_action_logs(payload: dict[str, Any] = Body(default={})) -> dict[str, object]:
    logs.clear_action_logs()
    return {"success": True}


@router.get("/auth-logs")
def get_auth_logs() -> dict[str, object]:
    return {"success": True, "logs": logs.list_auth_logs()}


@router.post("/append-auth-log")
def append_auth_log(payload: dict[str, Any] = Body(...)) -> dict[str, object]:
    message = str(payload.get("message") or "")
    if not message:
        raise bad_request("message is required")
    logs.append_auth_log(str(payload.get("timestamp") or ""), message)
    return {"success": True}


@router.post("/clear-auth-logs")
def clear_auth_logs(payload: dict[str, Any] = Body(default={})) -> dict[str, object]:
    logs.clear_auth_logs()
    return {"success": True}
