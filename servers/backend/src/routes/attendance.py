from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Body, Query

from ..services import attendance, events, students
from ._utils import bad_request, not_found

router = APIRouter(prefix="/api", tags=["attendance"])


@router.post("/save-attendance")
def save_attendance(payload: dict[str, Any] = Body(...)) -> dict[str, object]:
    items = payload.get("students")
    if not isinstance(items, list):
        items = []
    updated = attendance.save_attendance(items)
    affected_ids = []
    for item in items:
        if isinstance(item, dict):
            student_id = item.get("student_id") or item.get("studentId")
            if student_id and str(student_id) not in affected_ids:
                affected_ids.append(str(student_id))
    events.publish_event(
        "attendance_updated",
        {"type": "attendance_updated", "affectedIds": affected_ids},
    )
    return {"success": True, "updated": updated}


@router.post("/scan")
def scan(payload: dict[str, Any] = Body(...)) -> dict[str, object]:
    fingerprint = payload.get("fingerprint")
    if fingerprint is None or str(fingerprint).strip() == "":
        raise bad_request("fingerprint is required")
    student_id = attendance.scan_fingerprint(str(fingerprint))
    if not student_id:
        raise not_found("Student not found for fingerprint")
    student = students.get_student(student_id)
    if not student:
        raise not_found("Student not found")
    events.publish_event(
        "scan",
        {"type": "scan", "studentId": student_id, "affectedIds": [student_id]},
    )
    return student


@router.get("/students/{student_id}/attendance/trend")
def student_attendance_trend(student_id: str, month: str = Query(...)) -> dict[str, object]:
    if not students.student_exists(student_id):
        raise not_found("Student not found")
    try:
        points = attendance.student_attendance_trend(student_id, month)
    except ValueError as exc:
        raise bad_request(str(exc))
    return {"success": True, "points": points}


@router.get("/students/{student_id}/attendance")
def student_monthly_attendance(
    student_id: str,
    month: str | None = Query(default=None),
) -> dict[str, object]:
    if not students.student_exists(student_id):
        raise not_found("Student not found")
    try:
        data = attendance.student_monthly_attendance(student_id, month)
    except ValueError as exc:
        raise bad_request(str(exc))
    return {"success": True, **data}


@router.get("/students/{student_id}/summary")
def student_summary(student_id: str) -> dict[str, object]:
    if not students.student_exists(student_id):
        raise not_found("Student not found")
    return {"success": True, "summary": attendance.student_summary(student_id)}


@router.get("/attendance/aggregate")
def aggregate(
    start: str | None = Query(default=None),
    end: str | None = Query(default=None),
    grade: str | None = Query(default=None),
    classFilter: str | None = Query(default=None),
    roleFilter: str | None = Query(default=None),
    status: str | None = Query(default=None),
) -> dict[str, object]:
    try:
        data = attendance.aggregate_attendance(
            start=start,
            end=end,
            grade=grade,
            class_filter=classFilter,
            role_filter=roleFilter,
            status=status,
        )
    except ValueError as exc:
        raise bad_request(str(exc))
    return {"success": True, **data}


@router.get("/attendance/trend")
def attendance_trend(
    month: str = Query(...),
    grade: str | None = Query(default=None),
    classFilter: str | None = Query(default=None),
    roleFilter: str | None = Query(default=None),
    status: str | None = Query(default=None),
) -> dict[str, object]:
    try:
        points = attendance.attendance_trend(
            month=month,
            grade=grade,
            class_filter=classFilter,
            role_filter=roleFilter,
            status=status,
        )
    except ValueError as exc:
        raise bad_request(str(exc))
    return {"success": True, "points": points}


@router.get("/attendance/has_data")
def attendance_has_data(month: str | None = Query(default=None)) -> dict[str, object]:
    try:
        has_data = attendance.has_attendance_data(month)
    except ValueError as exc:
        raise bad_request(str(exc))
    return {"success": True, "hasData": has_data}


@router.post("/delete-history")
def delete_history() -> dict[str, object]:
    attendance.delete_history()
    events.publish_event("attendance_db_changed", {"type": "attendance_db_changed", "affectedIds": []})
    return {"success": True}


@router.post("/delete-all-student-data")
def delete_all_student_data() -> dict[str, object]:
    students.delete_all_students()
    attendance.delete_history()
    events.publish_event("students_refreshed", {"type": "students_refreshed", "affectedIds": []})
    events.publish_event("attendance_db_changed", {"type": "attendance_db_changed", "affectedIds": []})
    return {"success": True}
