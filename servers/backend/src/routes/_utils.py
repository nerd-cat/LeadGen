from __future__ import annotations

from fastapi import HTTPException

from ..services import auth


def bad_request(message: str) -> HTTPException:
    return HTTPException(status_code=400, detail=message)


def not_found(message: str = "Not found") -> HTTPException:
    return HTTPException(status_code=404, detail=message)


def require_optional_authorizer(payload: dict[str, object]) -> None:
    role = payload.get("authorizerRole")
    password = payload.get("authorizerPassword")
    if role is None and password is None:
        return
    if not role or password is None or not auth.verify_role_password(str(role), str(password)):
        raise HTTPException(status_code=403, detail="Invalid authorizer credentials")


def optional_int(value: object) -> int | None:
    if value is None or str(value).strip() == "":
        return None
    try:
        return int(str(value))
    except ValueError:
        return None
