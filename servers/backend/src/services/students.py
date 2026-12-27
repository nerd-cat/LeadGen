from __future__ import annotations

import sqlite3
from collections.abc import Iterable
from typing import cast

from ..db import attendance_connection, students_connection
from .common import (
    attendance_summary,
    check_in_epoch_ms,
    date_string,
    history_record,
    is_weekend,
    today_string,
)
from .student_ids import generate_student_id, is_sha1_hex


def _fingerprints_from_row(row: sqlite3.Row) -> list[str]:
    return [
        row["fingerprint1"] or "",
        row["fingerprint2"] or "",
        row["fingerprint3"] or "",
        row["fingerprint4"] or "",
    ]


def _fingerprints_from_payload(payload: dict[str, object], existing: list[str] | None = None) -> list[str]:
    base = list(existing) if existing else ["", "", "", ""]
    if "fingerprints" in payload and isinstance(payload["fingerprints"], (list, tuple)):
        for index, value in enumerate(list(payload["fingerprints"])[:4]):
            base[index] = str(value or "")
    else:
        for index in range(1, 5):
            key = f"fingerprint{index}"
            if key in payload:
                base[index - 1] = str(payload.get(key) or "")
    return base


def _sync_fingerprints(conn: sqlite3.Connection, student_id: str, fingerprints: list[str]) -> None:
    conn.execute("DELETE FROM student_fingerprints_id WHERE student_id = ?", (student_id,))
    for position, fingerprint in enumerate(fingerprints, start=1):
        if fingerprint:
            conn.execute(
                "INSERT INTO student_fingerprints_id (student_id, fingerprint, position) VALUES (?, ?, ?)",
                (student_id, fingerprint, position),
            )


def _load_attendance() -> tuple[dict[str, list[dict[str, object]]], set[str]]:
    records: dict[str, list[dict[str, object]]] = {}
    school_days: set[str] = set()
    with attendance_connection() as connection:
        rows = connection.execute(
            "SELECT student_id, date, status, check_in_time FROM attendance_records ORDER BY date DESC"
        ).fetchall()
    for row in rows:
        item = {
            "date": row["date"],
            "status": row["status"],
            "check_in_time": row["check_in_time"],
        }
        records.setdefault(row["student_id"], []).append(item)
        if not is_weekend(row["date"]):
            school_days.add(row["date"])
    return records, school_days


def _serialize_student(
    row: sqlite3.Row,
    records: list[dict[str, object]],
    date_text: str,
    school_days: set[str],
) -> dict[str, object]:
    record_by_date = {record["date"]: record for record in records}
    current_record = record_by_date.get(date_text)
    weekend = is_weekend(date_text)
    if weekend:
        status = "weekend"
    elif current_record:
        status = str(current_record["status"])
    else:
        status = "absent"
    current_check_in = current_record.get("check_in_time") if current_record else None
    has_scanned = bool(current_record and current_record.get("status") in {"on time", "late"})
    last_scan_time = check_in_epoch_ms(current_check_in, date_text) if has_scanned else None
    history = [
        history_record(
            str(record["date"]),
            str(record["status"]),
            str(record["check_in_time"]) if record.get("check_in_time") else None,
        )
        for record in records
    ]
    batch = row["batch"]
    return {
        "student_id": row["student_id"],
        "fingerprints": _fingerprints_from_row(row),
        "name": row["name"],
        "grade": row["grade"],
        "className": row["className"],
        "status": status,
        "hasScannedToday": has_scanned,
        "lastScanTime": last_scan_time,
        "role": row["role"],
        "bach": batch or "",
        "batch": batch or "",
        "specialRoles": row["specialRoles"] or "",
        "notes": row["notes"] or "",
        "contact": {
            "email": row["email"] or "",
            "phone": row["phone"] or "",
            "whatsapp": row["whatsapp_no"] or "",
        },
        "attendanceHistory": history,
        "summary": attendance_summary(records, school_days),
    }


def _matches_filters(
    student: dict[str, object],
    *,
    search_query: str | None,
    status_filter: str | None,
    grade_filter: str | None,
    class_filter: str | None,
    role_filter: str | None,
) -> bool:
    if search_query:
        needle = search_query.strip().lower()
        contact = cast(dict[str, object], student["contact"])
        haystack = " ".join(
            [
                str(student.get("name") or ""),
                str(contact.get("phone") or ""),
                str(contact.get("whatsapp") or ""),
                str(contact.get("email") or ""),
            ]
        ).lower()
        if needle not in haystack:
            return False
    if status_filter and str(status_filter).strip().lower() not in {"", "all"}:
        wanted = str(status_filter).strip().lower()
        if wanted in {"ontime", "on_time"}:
            wanted = "on time"
        if str(student.get("status")) != wanted:
            return False
    if grade_filter and str(grade_filter).strip().lower() not in {"", "all"}:
        if str(student.get("grade")) != str(grade_filter).strip():
            return False
    if class_filter and str(class_filter).strip().lower() not in {"", "all"}:
        if str(student.get("className")) != str(class_filter).strip():
            return False
    if role_filter and str(role_filter).strip().lower() not in {"", "all"}:
        wanted_role = str(role_filter).strip()
        current_role = student.get("role")
        if wanted_role.lower() == "none":
            if current_role:
                return False
        elif str(current_role or "") != wanted_role:
            return False
    return True


def list_students(
    *,
    date_text: str | None = None,
    search_query: str | None = None,
    status_filter: str | None = None,
    grade_filter: str | None = None,
    class_filter: str | None = None,
    role_filter: str | None = None,
) -> list[dict[str, object]]:
    target_date = date_string(date_text or today_string())
    records, school_days = _load_attendance()
    with students_connection() as connection:
        rows = connection.execute(
            "SELECT * FROM students ORDER BY name COLLATE NOCASE, student_id"
        ).fetchall()
    result = []
    for row in rows:
        student = _serialize_student(row, records.get(row["student_id"], []), target_date, school_days)
        if _matches_filters(
            student,
            search_query=search_query,
            status_filter=status_filter,
            grade_filter=grade_filter,
            class_filter=class_filter,
            role_filter=role_filter,
        ):
            result.append(student)
    return result


def get_student(student_id: str, date_text: str | None = None) -> dict[str, object] | None:
    target_date = date_string(date_text or today_string())
    records, school_days = _load_attendance()
    with students_connection() as connection:
        row = connection.execute("SELECT * FROM students WHERE student_id = ?", (student_id,)).fetchone()
    if not row:
        return None
    return _serialize_student(row, records.get(student_id, []), target_date, school_days)


def student_exists(student_id: str) -> bool:
    with students_connection() as connection:
        return (
            connection.execute("SELECT 1 FROM students WHERE student_id = ? LIMIT 1", (student_id,)).fetchone()
            is not None
        )


def _extract_phone(payload: dict[str, object]) -> str:
    raw_contact = payload.get("contact")
    contact = cast(dict[str, object], raw_contact) if isinstance(raw_contact, dict) else {}
    value = contact.get("phone", payload.get("phone", ""))
    return str(value or "")


def _extract_email(payload: dict[str, object]) -> str:
    raw_contact = payload.get("contact")
    contact = cast(dict[str, object], raw_contact) if isinstance(raw_contact, dict) else {}
    value = contact.get("email", payload.get("email", ""))
    return str(value or "")


def _extract_whatsapp(payload: dict[str, object]) -> str:
    raw_contact = payload.get("contact")
    contact: dict[str, object] = cast(dict[str, object], raw_contact) if isinstance(raw_contact, dict) else {}
    if "whatsapp" in contact:
        value = contact.get("whatsapp")
    elif "whatsapp_no" in contact:
        value = contact.get("whatsapp_no")
    elif "whatsapp" in payload:
        value = payload.get("whatsapp")
    elif "whatsapp_no" in payload:
        value = payload.get("whatsapp_no")
    else:
        value = ""
    return str(value or "")


def _extract_role(value: object) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    if not text or text.lower() == "none":
        return None
    return text


def _extract_batch(payload: dict[str, object]) -> str | None:
    if "batch" in payload:
        value = payload.get("batch")
    elif "bach" in payload:
        value = payload.get("bach")
    else:
        return None
    if value is None:
        return None
    text = str(value).strip()
    return text or None


def _extract_grade(value: object) -> int:
    try:
        return int(str(value).strip())
    except (TypeError, ValueError) as exc:
        raise ValueError("grade must be an integer") from exc


def _insert_student(conn: sqlite3.Connection, payload: dict[str, object], *, student_id: str | None = None) -> str:
    name = str(payload.get("name") or "").strip()
    if not name:
        raise ValueError("name is required")
    grade = _extract_grade(payload.get("grade"))
    class_name = str(payload.get("className") or payload.get("class") or "").strip()
    role = _extract_role(payload.get("role"))
    batch = _extract_batch(payload)
    phone = _extract_phone(payload)
    email = _extract_email(payload)
    whatsapp = _extract_whatsapp(payload)
    special_roles = payload.get("specialRoles")
    notes = payload.get("notes")
    fingerprints = _fingerprints_from_payload(payload)
    sid = student_id if student_id and is_sha1_hex(student_id) else generate_student_id(
        name, grade, class_name, connection=conn
    )
    conn.execute(
        """
        INSERT INTO students (
            student_id, name, grade, className, role, batch, phone, whatsapp_no, email,
            specialRoles, notes, fingerprint1, fingerprint2, fingerprint3, fingerprint4
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            sid,
            name,
            grade,
            class_name,
            role,
            batch,
            phone,
            whatsapp,
            email,
            str(special_roles) if special_roles is not None else "",
            str(notes) if notes is not None else "",
            fingerprints[0],
            fingerprints[1],
            fingerprints[2],
            fingerprints[3],
        ),
    )
    _sync_fingerprints(conn, sid, fingerprints)
    return sid


def add_student(payload: dict[str, object]) -> dict[str, object]:
    with students_connection() as connection:
        student_id = _insert_student(connection, payload)
    student = get_student(student_id)
    if student is None:
        raise RuntimeError("Failed to load newly created student")
    return student


def _update_student_on_connection(
    conn: sqlite3.Connection,
    student_id: str,
    data: dict[str, object],
) -> bool:
    row = conn.execute("SELECT * FROM students WHERE student_id = ?", (student_id,)).fetchone()
    if not row:
        return False
    current = dict(row)
    current_fingerprints = _fingerprints_from_row(row)

    if "name" in data:
        name = str(data.get("name") or "").strip()
        if not name:
            raise ValueError("name is required")
        current["name"] = name
    if "grade" in data:
        current["grade"] = _extract_grade(data.get("grade"))
    if "className" in data or "class" in data:
        current["className"] = str(data.get("className", data.get("class", "")) or "").strip()
    if "role" in data:
        current["role"] = _extract_role(data.get("role"))
    if "batch" in data or "bach" in data:
        current["batch"] = _extract_batch(data)
    if "phone" in data:
        current["phone"] = str(data.get("phone") or "")
    if "email" in data:
        current["email"] = str(data.get("email") or "")
    if "whatsapp" in data:
        current["whatsapp_no"] = str(data.get("whatsapp") or "")
    if "whatsapp_no" in data:
        current["whatsapp_no"] = str(data.get("whatsapp_no") or "")
    contact = data.get("contact")
    if isinstance(contact, dict):
        if "phone" in contact:
            current["phone"] = str(contact.get("phone") or "")
        if "email" in contact:
            current["email"] = str(contact.get("email") or "")
        if "whatsapp" in contact:
            current["whatsapp_no"] = str(contact.get("whatsapp") or "")
        elif "whatsapp_no" in contact:
            current["whatsapp_no"] = str(contact.get("whatsapp_no") or "")
    if "specialRoles" in data:
        value = data.get("specialRoles")
        current["specialRoles"] = str(value) if value is not None else ""
    if "notes" in data:
        value = data.get("notes")
        current["notes"] = str(value) if value is not None else ""

    fingerprints = current_fingerprints
    if "fingerprints" in data or any(f"fingerprint{i}" in data for i in range(1, 5)):
        fingerprints = _fingerprints_from_payload(data, current_fingerprints)

    conn.execute(
        """
        UPDATE students
        SET name = ?, grade = ?, className = ?, role = ?, batch = ?, phone = ?,
            whatsapp_no = ?, email = ?, specialRoles = ?, notes = ?,
            fingerprint1 = ?, fingerprint2 = ?, fingerprint3 = ?, fingerprint4 = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE student_id = ?
        """,
        (
            current["name"],
            current["grade"],
            current["className"],
            current["role"],
            current["batch"],
            current["phone"],
            current["whatsapp_no"],
            current["email"],
            current["specialRoles"],
            current["notes"],
            fingerprints[0],
            fingerprints[1],
            fingerprints[2],
            fingerprints[3],
            student_id,
        ),
    )
    _sync_fingerprints(conn, student_id, fingerprints)
    return True


def update_student(student_id: str, data: dict[str, object]) -> dict[str, object] | None:
    with students_connection() as connection:
        if not _update_student_on_connection(connection, student_id, data):
            return None
    return get_student(student_id)


def remove_student(student_id: str) -> bool:
    with students_connection() as connection:
        row = connection.execute(
            "SELECT 1 FROM students WHERE student_id = ? LIMIT 1", (student_id,)
        ).fetchone()
        if not row:
            return False
        connection.execute("DELETE FROM student_fingerprints_id WHERE student_id = ?", (student_id,))
        connection.execute("DELETE FROM students WHERE student_id = ?", (student_id,))
    with attendance_connection() as connection:
        connection.execute("DELETE FROM attendance_records WHERE student_id = ?", (student_id,))
    return True


def delete_all_students() -> int:
    with students_connection() as connection:
        count = connection.execute("SELECT COUNT(*) FROM students").fetchone()[0]
        connection.execute("DELETE FROM student_fingerprints_id")
        connection.execute("DELETE FROM students")
    return int(count)


def import_students(items: Iterable[dict[str, object]]) -> int:
    count = 0
    with students_connection() as connection:
        for item in items:
            if not isinstance(item, dict):
                continue
            if not str(item.get("name") or "").strip():
                continue
            candidate_id = item.get("student_id") or item.get("studentId") or item.get("id")
            sid = str(candidate_id) if candidate_id and is_sha1_hex(str(candidate_id)) else None
            if sid and connection.execute(
                "SELECT 1 FROM students WHERE student_id = ? LIMIT 1", (sid,)
            ).fetchone():
                _update_student_on_connection(connection, sid, item)
            else:
                _insert_student(connection, item, student_id=sid)
            count += 1
    return count


def static_filter_values() -> dict[str, object]:
    return {
        "grades": [str(grade) for grade in range(6, 14)],
        "classes": ["Bala", "Diri", "Edi", "Guna", "Nena", "Suru", "Viru"],
        "roles": [
            "Head Prefect",
            "Deputy Head Prefect",
            "Super Senior Prefect",
            "Senior Prefect",
            "Junior Prefect",
            "Debate Team Captain",
            "Science Club President",
            "Sports Captain",
        ],
    }
