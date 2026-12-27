from __future__ import annotations

from datetime import date, datetime, timedelta

from ..config import settings
from ..db import attendance_connection, students_connection
from .common import (
    VALID_STATUSES,
    arrival_fields,
    attendance_summary,
    check_in_datetime,
    date_string,
    history_record,
    is_weekend,
    month_bounds,
    normalize_status,
    parse_check_in,
    parse_date,
    today_string,
)


def _upsert_record(
    conn,
    student_id: str,
    date_text: str,
    status: str,
    check_in_time: str | None,
) -> None:
    conn.execute(
        """
        INSERT INTO attendance_records (student_id, date, status, check_in_time)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(student_id, date) DO UPDATE SET
            status = excluded.status,
            check_in_time = excluded.check_in_time,
            updated_at = CURRENT_TIMESTAMP
        """,
        (student_id, date_text, status, check_in_time),
    )
    if not is_weekend(date_text):
        conn.execute(
            "INSERT OR IGNORE INTO school_days (date) VALUES (?)",
            (date_text,),
        )


def save_attendance(students_payload: list[object]) -> int:
    updated = 0
    with students_connection() as student_conn:
        valid_ids = {
            row["student_id"]
            for row in student_conn.execute("SELECT student_id FROM students").fetchall()
        }
    if not valid_ids:
        return 0
    with attendance_connection() as connection:
        for item in students_payload:
            if not isinstance(item, dict):
                continue
            student_id = item.get("student_id") or item.get("studentId")
            if not student_id or str(student_id) not in valid_ids:
                continue
            student_id = str(student_id)
            history = item.get("attendanceHistory")
            records: list[object] = list(history) if isinstance(history, list) else []
            if not records and item.get("date") and item.get("status"):
                records = [item]
            for record in records:
                if not isinstance(record, dict):
                    continue
                raw_date = record.get("date") or record.get("label")
                if not raw_date:
                    continue
                try:
                    date_text = date_string(raw_date)
                except ValueError:
                    continue
                status = normalize_status(record.get("status"))
                if status not in VALID_STATUSES:
                    continue
                check_in_raw = (
                    record.get("checkInTime")
                    if "checkInTime" in record
                    else record.get("check_in_time")
                )
                check_in = None if status == "absent" else parse_check_in(check_in_raw, date_text)
                _upsert_record(connection, student_id, date_text, status, check_in)
                updated += 1
    return updated


def scan_fingerprint(fingerprint: str) -> str | None:
    value = str(fingerprint or "").strip()
    if not value:
        return None
    with students_connection() as connection:
        row = connection.execute(
            """
            SELECT student_id FROM students
            WHERE (fingerprint1 = ? AND fingerprint1 <> '')
               OR (fingerprint2 = ? AND fingerprint2 <> '')
               OR (fingerprint3 = ? AND fingerprint3 <> '')
               OR (fingerprint4 = ? AND fingerprint4 <> '')
            ORDER BY student_id
            LIMIT 1
            """,
            (value, value, value, value),
        ).fetchone()
    if not row:
        return None
    student_id = str(row["student_id"])
    now = datetime.now()
    cutoff = now.replace(
        hour=settings.late_cutoff_hour,
        minute=settings.late_cutoff_minute,
        second=0,
        microsecond=0,
    )
    status = "on time" if now <= cutoff else "late"
    date_text = now.date().isoformat()
    check_in_time = now.isoformat(timespec="seconds")
    with attendance_connection() as connection:
        _upsert_record(connection, student_id, date_text, status, check_in_time)
    return student_id


def _load_records_for_range(start: str | None, end: str | None) -> list[dict[str, object]]:
    query = "SELECT student_id, date, status, check_in_time FROM attendance_records"
    params: list[object] = []
    conditions = []
    if start:
        conditions.append("date >= ?")
        params.append(start)
    if end:
        conditions.append("date <= ?")
        params.append(end)
    if conditions:
        query += " WHERE " + " AND ".join(conditions)
    query += " ORDER BY date ASC, student_id ASC"
    with attendance_connection() as connection:
        rows = connection.execute(query, params).fetchall()
    return [
        {
            "student_id": row["student_id"],
            "date": row["date"],
            "status": row["status"],
            "check_in_time": row["check_in_time"],
        }
        for row in rows
    ]


def _roster(
    grade: str | None = None,
    class_filter: str | None = None,
    role_filter: str | None = None,
) -> list[dict[str, object]]:
    with students_connection() as connection:
        rows = connection.execute(
            "SELECT student_id, name, grade, className, role FROM students ORDER BY name COLLATE NOCASE"
        ).fetchall()
    result = []
    for row in rows:
        if grade and str(grade).strip().lower() not in {"", "all"}:
            if str(row["grade"]) != str(grade).strip():
                continue
        if class_filter and str(class_filter).strip().lower() not in {"", "all"}:
            if str(row["className"]) != str(class_filter).strip():
                continue
        if role_filter and str(role_filter).strip().lower() not in {"", "all"}:
            wanted = str(role_filter).strip()
            if wanted.lower() == "none":
                if row["role"]:
                    continue
            elif str(row["role"] or "") != wanted:
                continue
        result.append(dict(row))
    return result


def _status_filter_value(value: str | None) -> str | None:
    if not value or str(value).strip().lower() in {"", "all"}:
        return None
    normalized = normalize_status(value)
    if normalized in VALID_STATUSES:
        return normalized
    return None


def aggregate_attendance(
    *,
    start: str | None,
    end: str | None,
    grade: str | None = None,
    class_filter: str | None = None,
    role_filter: str | None = None,
    status: str | None = None,
) -> dict[str, object]:
    start_date = parse_date(start) if start else parse_date(end) if end else date.today()
    end_date = parse_date(end) if end else start_date
    if end_date < start_date:
        start_date, end_date = end_date, start_date
    roster = _roster(grade, class_filter, role_filter)
    status_filter = _status_filter_value(status)
    records = _load_records_for_range(start_date.isoformat(), end_date.isoformat())
    record_map = {(item["student_id"], item["date"]): item["status"] for item in records}
    record_dates = {str(item["date"]) for item in records}
    dates: list[date] = []
    cursor = start_date
    while cursor <= end_date:
        if cursor.weekday() < 5 or cursor.isoformat() in record_dates or start_date == end_date:
            dates.append(cursor)
        cursor += timedelta(days=1)
    statuses: list[tuple[int, str]] = []
    for current_date in dates:
        date_iso = current_date.isoformat()
        weekend = is_weekend(date_iso)
        for student in roster:
            student_id = str(student["student_id"])
            if weekend and (student_id, date_iso) not in record_map:
                current_status = "weekend"
            else:
                current_status = str(record_map.get((student_id, date_iso)) or "absent")
            if status_filter and current_status != status_filter:
                continue
            statuses.append((int(str(student["grade"])), current_status))
    total = len(statuses)
    on_time_count = sum(1 for _, item_status in statuses if item_status == "on time")
    late_count = sum(1 for _, item_status in statuses if item_status == "late")
    absent_count = max(0, total - on_time_count - late_count)
    grades: dict[int, dict[str, int]] = {}
    for grade_value, item_status in statuses:
        bucket = grades.setdefault(
            grade_value,
            {"total": 0, "on time": 0, "late": 0, "absent": 0},
        )
        bucket["total"] += 1
        if item_status == "on time":
            bucket["on time"] += 1
        elif item_status == "late":
            bucket["late"] += 1
        else:
            bucket["absent"] += 1
    grade_bars = []
    for grade_value in sorted(grades):
        bucket = grades[grade_value]
        denominator = bucket["total"] or 1
        grade_bars.append(
            {
                "grade": grade_value,
                "onTime": bucket["on time"] / denominator,
                "late": bucket["late"] / denominator,
                "absent": bucket["absent"] / denominator,
                "onTimeCount": bucket["on time"],
                "lateCount": bucket["late"],
                "absentCount": bucket["absent"],
            }
        )
    return {
        "pie": {
            "studentCount": total,
            "onTimeDays": on_time_count,
            "lateDays": late_count,
            "absentDays": absent_count,
        },
        "gradeBars": grade_bars,
    }


def attendance_trend(
    *,
    month: str,
    grade: str | None = None,
    class_filter: str | None = None,
    role_filter: str | None = None,
    status: str | None = None,
) -> list[dict[str, object]]:
    start_iso, end_exclusive = month_bounds(month)
    start_date = parse_date(start_iso)
    end_date = parse_date(end_exclusive) - timedelta(days=1)
    roster = _roster(grade, class_filter, role_filter)
    status_filter = _status_filter_value(status)
    records = _load_records_for_range(start_iso, end_date.isoformat())
    record_map = {(item["student_id"], item["date"]): item["status"] for item in records}
    record_dates = {str(item["date"]) for item in records}
    with attendance_connection() as connection:
        school_day_rows = connection.execute(
            "SELECT date FROM school_days WHERE date >= ? AND date < ? ORDER BY date",
            (start_iso, end_exclusive),
        ).fetchall()
    dates = {row["date"] for row in school_day_rows} | record_dates
    points = []
    for date_text in sorted(dates):
        if is_weekend(date_text):
            continue
        matching_students = []
        for student in roster:
            student_id = str(student["student_id"])
            current_status = str(record_map.get((student_id, date_text)) or "absent")
            if status_filter and current_status != status_filter:
                continue
            matching_students.append(current_status)
        total = len(matching_students)
        on_time = sum(1 for item_status in matching_students if item_status == "on time")
        late = sum(1 for item_status in matching_students if item_status == "late")
        absent = max(0, total - on_time - late)
        percentage = lambda count: round((count / total) * 100, 2) if total else 0
        points.append(
            {
                "label": date_text,
                "date": date_text,
                "on_time": on_time,
                "late": late,
                "absent": absent,
                "studentCount": total,
                "percent": percentage(on_time + late),
                "on_time_percent": percentage(on_time),
                "late_percent": percentage(late),
                "absent_percent": percentage(absent),
            }
        )
    return points


def student_monthly_attendance(student_id: str, month: str | None) -> dict[str, object]:
    conditions = ["student_id = ?"]
    params: list[object] = [student_id]
    if month:
        start_iso, end_exclusive = month_bounds(month)
        conditions.append("date >= ?")
        conditions.append("date < ?")
        params.extend([start_iso, end_exclusive])
        with attendance_connection() as connection:
            rows = connection.execute(
                f"SELECT date, status, check_in_time FROM attendance_records WHERE {' AND '.join(conditions)} ORDER BY date DESC",
                params,
            ).fetchall()
            school_rows = connection.execute(
                "SELECT date FROM school_days WHERE date >= ? AND date < ? ORDER BY date",
                (start_iso, end_exclusive),
            ).fetchall()
            record_day_rows = connection.execute(
                "SELECT DISTINCT date FROM attendance_records WHERE date >= ? AND date < ? ORDER BY date",
                (start_iso, end_exclusive),
            ).fetchall()
    else:
        with attendance_connection() as connection:
            rows = connection.execute(
                "SELECT date, status, check_in_time FROM attendance_records WHERE student_id = ? ORDER BY date DESC",
                (student_id,),
            ).fetchall()
            school_rows = connection.execute("SELECT date FROM school_days ORDER BY date").fetchall()
            record_day_rows = connection.execute(
                "SELECT DISTINCT date FROM attendance_records ORDER BY date"
            ).fetchall()
    school_days = {row["date"] for row in school_rows}
    school_days.update(
        row["date"] for row in record_day_rows if not is_weekend(row["date"])
    )
    history = [
        history_record(row["date"], row["status"], row["check_in_time"])
        for row in rows
    ]
    return {"attendanceHistory": history, "schoolDays": sorted(school_days)}


def student_attendance_trend(student_id: str, month: str) -> list[dict[str, object]]:
    start_iso, end_exclusive = month_bounds(month)
    with attendance_connection() as connection:
        rows = connection.execute(
            """
            SELECT date, status, check_in_time FROM attendance_records
            WHERE student_id = ? AND date >= ? AND date < ?
            ORDER BY date ASC
            """,
            (student_id, start_iso, end_exclusive),
        ).fetchall()
    points = []
    for row in rows:
        status = row["status"]
        check_in = row["check_in_time"]
        arrival = arrival_fields(check_in, row["date"])
        points.append(
            {
                "date": row["date"],
                "label": row["date"],
                "status": status,
                "on_time": 1 if status == "on time" else 0,
                "late": 1 if status == "late" else 0,
                "absent": 1 if status == "absent" else 0,
                "checkInTime": check_in,
                "arrival_ts": arrival["arrival_ts"],
                "arrival_minutes": arrival["arrival_minutes"],
                "arrival_local": arrival["arrival_local"],
            }
        )
    return points


def student_summary(student_id: str) -> dict[str, int]:
    with attendance_connection() as connection:
        all_rows = connection.execute("SELECT date FROM attendance_records").fetchall()
        records = connection.execute(
            "SELECT date, status FROM attendance_records WHERE student_id = ?",
            (student_id,),
        ).fetchall()
    school_days = {row["date"] for row in all_rows if not is_weekend(row["date"])}
    student_records = [{"date": row["date"], "status": row["status"]} for row in records]
    return attendance_summary(student_records, school_days)


def has_attendance_data(month: str | None = None) -> bool:
    with attendance_connection() as connection:
        if month:
            start_iso, end_exclusive = month_bounds(month)
            row = connection.execute(
                "SELECT 1 FROM attendance_records WHERE date >= ? AND date < ? LIMIT 1",
                (start_iso, end_exclusive),
            ).fetchone()
            if row:
                return True
            row = connection.execute(
                "SELECT 1 FROM school_days WHERE date >= ? AND date < ? LIMIT 1",
                (start_iso, end_exclusive),
            ).fetchone()
            return row is not None
        row = connection.execute("SELECT 1 FROM attendance_records LIMIT 1").fetchone()
        if row:
            return True
        return connection.execute("SELECT 1 FROM school_days LIMIT 1").fetchone() is not None


def delete_history() -> None:
    with attendance_connection() as connection:
        connection.execute("DELETE FROM attendance_records")
        connection.execute("DELETE FROM school_days")


def all_attendance_records() -> list[dict[str, object]]:
    with attendance_connection() as connection:
        rows = connection.execute(
            "SELECT student_id, date, status, check_in_time FROM attendance_records ORDER BY date ASC, student_id ASC"
        ).fetchall()
    return [dict(row) for row in rows]


def all_school_days() -> list[str]:
    with attendance_connection() as connection:
        rows = connection.execute("SELECT date FROM school_days ORDER BY date").fetchall()
    return [str(row["date"]) for row in rows]


def get_attendance_record(student_id: str, date_text: str) -> dict[str, object] | None:
    with attendance_connection() as connection:
        row = connection.execute(
            "SELECT date, status, check_in_time FROM attendance_records WHERE student_id = ? AND date = ?",
            (student_id, date_text),
        ).fetchone()
    return dict(row) if row else None


def normalize_import_record(record: dict[str, object]) -> tuple[str, str, str | None] | None:
    date_raw = record.get("date") or record.get("label")
    if not date_raw:
        return None
    try:
        date_text = date_string(date_raw)
    except ValueError:
        return None
    status = normalize_status(record.get("status"))
    if status not in VALID_STATUSES:
        return None
    check_in_raw = record.get("checkInTime") if "checkInTime" in record else record.get("check_in_time")
    check_in = None if status == "absent" else parse_check_in(check_in_raw, date_text)
    return date_text, status, check_in
