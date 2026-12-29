from __future__ import annotations

import base64
import hashlib
import hmac
import json
import secrets
import time

from ..runtime import settings
from ..db import students_connection


def _b64encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode("ascii").rstrip("=")


def _b64decode(text: str) -> bytes:
    padding = "=" * (-len(text) % 4)
    return base64.urlsafe_b64decode(text + padding)


def _sign(payload: str) -> str:
    return hmac.new(settings.token_secret.encode("utf-8"), payload.encode("utf-8"), hashlib.sha256).hexdigest()


def issue_token(role: str) -> str:
    payload = {
        "role": role,
        "exp": int(time.time()) + int(settings.token_ttl_seconds),
        "jti": secrets.token_hex(8),
    }
    encoded = _b64encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    return f"{encoded}.{_sign(encoded)}"


def verify_role_password(role: str, password: str) -> bool:
    if not role or password is None:
        return False
    with students_connection() as connection:
        row = connection.execute(
            "SELECT password FROM passwords WHERE role = ?",
            (str(role),),
        ).fetchone()
    if not row:
        return False
    return hmac.compare_digest(str(row["password"]), str(password))


def verify_token(token: str) -> dict[str, object] | None:
    if not token or "." not in token:
        return None
    encoded, signature = token.split(".", 1)
    expected = _sign(encoded)
    if not hmac.compare_digest(signature, expected):
        return None
    try:
        payload = json.loads(_b64decode(encoded).decode("utf-8"))
    except (ValueError, json.JSONDecodeError):
        return None
    if not isinstance(payload, dict):
        return None
    if int(payload.get("exp", 0)) < int(time.time()):
        return None
    role = str(payload.get("role") or "")
    with students_connection() as connection:
        row = connection.execute("SELECT 1 FROM passwords WHERE role = ?", (role,)).fetchone()
    if not row:
        return None
    return payload


def authenticate(role: str, password: str) -> dict[str, object] | None:
    normalized_role = str(role or "").strip()
    if not verify_role_password(normalized_role, password):
        return None
    return {"success": True, "token": issue_token(normalized_role), "role": normalized_role}


def update_passwords(
    passwords: dict[str, object],
    authorizer_role: str,
    authorizer_password: str,
) -> int:
    if not verify_role_password(authorizer_role, authorizer_password):
        raise PermissionError("Invalid authorizer credentials")
    allowed_roles = set(settings.default_passwords.keys())
    updated = 0
    with students_connection() as connection:
        for role, password in passwords.items():
            if role not in allowed_roles:
                continue
            if password is None or str(password) == "":
                continue
            connection.execute(
                """
                INSERT INTO passwords (role, password, updated_at)
                VALUES (?, ?, CURRENT_TIMESTAMP)
                ON CONFLICT(role) DO UPDATE SET
                    password = excluded.password,
                    updated_at = CURRENT_TIMESTAMP
                """,
                (role, str(password)),
            )
            updated += 1
    return updated


def get_passwords() -> dict[str, str]:
    with students_connection() as connection:
        rows = connection.execute("SELECT role, password FROM passwords").fetchall()
    return {str(row["role"]): str(row["password"]) for row in rows}
