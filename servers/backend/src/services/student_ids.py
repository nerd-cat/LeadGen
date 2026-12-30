from __future__ import annotations

import os
import re
import secrets
import sqlite3
import threading
import time
import uuid
from collections.abc import Collection

from ..db import attendance_connection, students_connection

UUID7_PATTERN = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$")
SHA1_PATTERN = re.compile(r"^[0-9a-f]{40}$")

_lock = threading.Lock()
_last_ms = 0
_counter = 0


def is_uuid7(value: object) -> bool:
    return isinstance(value, str) and UUID7_PATTERN.fullmatch(value) is not None


def is_sha1_hex(value: object) -> bool:
    return isinstance(value, str) and SHA1_PATTERN.fullmatch(value) is not None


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


def _fresh_uuid7(used: Collection[str]) -> str:
    while True:
        candidate = generate_uuid7()
        if candidate not in used:
            return candidate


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
    for _ in range(max_attempts):
        candidate = generate_uuid7()
        if not _exists(candidate, connection, existing_ids):
            return candidate
    raise RuntimeError("Unable to generate a unique student ID")


def migrate_legacy_student_ids() -> int:
    mapping: dict[str, str] = {}
    with students_connection() as student_conn:
        student_conn.execute("BEGIN IMMEDIATE")
        rows = student_conn.execute("SELECT student_id FROM students ORDER BY student_id").fetchall()
        used: set[str] = {str(row["student_id"]) for row in rows}
        for row in rows:
            old_id = str(row["student_id"])
            if is_sha1_hex(old_id):
                mapping[old_id] = _fresh_uuid7(used)
                used.add(mapping[old_id])
        if mapping:
            for table in ("students", "student_fingerprints_id", "student_backup_items"):
                for old_id, new_id in mapping.items():
                    student_conn.execute(
                        f"UPDATE {table} SET student_id = ? WHERE student_id = ?",
                        (new_id, old_id),
                    )
        with attendance_connection() as attendance_conn:
            attendance_rows = attendance_conn.execute("SELECT DISTINCT student_id FROM attendance_records").fetchall()
            backup_rows = attendance_conn.execute("SELECT DISTINCT student_id FROM attendance_backup_items").fetchall()
            attendance_ids = {str(row["student_id"]) for row in attendance_rows} | {
                str(row["student_id"]) for row in backup_rows
            }
            for old_id in sorted(attendance_ids):
                if is_sha1_hex(old_id) and old_id not in mapping:
                    mapping[old_id] = _fresh_uuid7(used)
                    used.add(mapping[old_id])
            if mapping:
                for table in ("attendance_records", "attendance_backup_items"):
                    for old_id, new_id in mapping.items():
                        attendance_conn.execute(
                            f"UPDATE {table} SET student_id = ? WHERE student_id = ?",
                            (new_id, old_id),
                        )
    return len(mapping)
