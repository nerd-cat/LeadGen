from __future__ import annotations

from ..db import students_connection


def list_action_logs() -> list[dict[str, str]]:
    with students_connection() as connection:
        rows = connection.execute(
            "SELECT timestamp, action FROM action_logs ORDER BY id DESC"
        ).fetchall()
    return [{"timestamp": str(row["timestamp"]), "action": str(row["action"])} for row in rows]


def append_action_log(timestamp: str, action: str) -> None:
    with students_connection() as connection:
        connection.execute(
            "INSERT INTO action_logs (timestamp, action) VALUES (?, ?)",
            (str(timestamp), str(action)),
        )


def clear_action_logs() -> None:
    with students_connection() as connection:
        connection.execute("DELETE FROM action_logs")


def list_auth_logs() -> list[dict[str, str]]:
    with students_connection() as connection:
        rows = connection.execute(
            "SELECT timestamp, message FROM auth_logs ORDER BY id DESC"
        ).fetchall()
    return [{"timestamp": str(row["timestamp"]), "message": str(row["message"])} for row in rows]


def append_auth_log(timestamp: str, message: str) -> None:
    with students_connection() as connection:
        connection.execute(
            "INSERT INTO auth_logs (timestamp, message) VALUES (?, ?)",
            (str(timestamp), str(message)),
        )


def clear_auth_logs() -> None:
    with students_connection() as connection:
        connection.execute("DELETE FROM auth_logs")
