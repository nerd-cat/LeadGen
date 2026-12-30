from __future__ import annotations

import os
import re
import secrets
import sqlite3
import threading
import time
import uuid
from collections.abc import Collection

UUID7_PATTERN = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$")

_lock = threading.Lock()
_last_ms = 0
_counter = 0


def is_uuid7(value: object) -> bool:
    return isinstance(value, str) and UUID7_PATTERN.fullmatch(value) is not None


def generate_uuid7() -> str:
    global _last_ms, _counter
    with _lock:
        now_ms = time.time_ns() // 1_000_000
        if now_ms > _last_ms:
            _last_ms = now_ms
            _counter = secrets.randbits(12)
        else:
            if _counter < 0xFFF:
                _counter += 1
            else:
                _last_ms += 1
                _counter = 0
        rand_b = int.from_bytes(os.urandom(8), "big") & ((1 << 62) - 1)
        value = (_last_ms << 80) | (0x7 << 76) | (_counter << 64) | (0b10 << 62) | rand_b
        return str(uuid.UUID(int=value))


def _exists(student_id: str, connection: sqlite3.Connection | None, existing_ids: Collection[str] | None) -> bool:
    if existing_ids is not None and student_id in existing_ids:
        return True
    if connection is not None:
        row = connection.execute(
            "SELECT 1 FROM students WHERE student_id = ? LIMIT 1",
            (student_id,),
        ).fetchone()
        return row is not None
    return False


def generate_student_id(
    *,
    existing_ids: Collection[str] | None = None,
    connection: sqlite3.Connection | None = None,
    max_attempts: int = 100,
) -> str:
    if max_attempts < 1:
        raise ValueError("max_attempts must be positive")
    for _ in range(max_attempts):
        candidate = generate_uuid7()
        if not _exists(candidate, connection, existing_ids):
            return candidate
    raise RuntimeError("Unable to generate a unique student ID")
