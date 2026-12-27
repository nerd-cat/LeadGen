from __future__ import annotations

import hashlib
import re
import sqlite3
import uuid
from collections.abc import Collection

SHA1_PATTERN = re.compile(r"^[0-9a-f]{40}$")


def is_sha1_hex(value: object) -> bool:
    return isinstance(value, str) and SHA1_PATTERN.fullmatch(value) is not None


def compute_student_id(seed: str) -> str:
    return hashlib.sha1(seed.encode("utf-8")).hexdigest()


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
    name: str = "",
    grade: int | str = "",
    class_name: str = "",
    *,
    seed: str | None = None,
    existing_ids: Collection[str] | None = None,
    connection: sqlite3.Connection | None = None,
    max_attempts: int = 100,
) -> str:
    if max_attempts < 1:
        raise ValueError("max_attempts must be positive")
    base = seed if seed is not None else f"{name}\x1f{grade}\x1f{class_name}\x1f{uuid.uuid4().hex}"
    for attempt in range(max_attempts):
        candidate = compute_student_id(f"{base}\x1f{attempt}")
        if not _exists(candidate, connection, existing_ids):
            return candidate
    raise RuntimeError("Unable to generate a unique student ID")
