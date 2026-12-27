from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Body, HTTPException, Query

from ..services import students
from ._utils import bad_request, not_found

router = APIRouter(prefix="/api", tags=["students"])


@router.get("/students")
def get_students(
    date: str | None = Query(default=None),
    searchQuery: str | None = Query(default=None),
    statusFilter: str | None = Query(default=None),
    gradeFilter: str | None = Query(default=None),
    classFilter: str | None = Query(default=None),
    roleFilter: str | None = Query(default=None),
) -> dict[str, object]:
    try:
        items = students.list_students(
            date_text=date,
            search_query=searchQuery,
            status_filter=statusFilter,
            grade_filter=gradeFilter,
            class_filter=classFilter,
            role_filter=roleFilter,
        )
    except ValueError as exc:
        raise bad_request(str(exc))
    return {"success": True, "students": items}


@router.get("/students/{student_id}")
def get_student(student_id: str, date: str | None = Query(default=None)) -> dict[str, object]:
    try:
        student = students.get_student(student_id, date)
    except ValueError as exc:
        raise bad_request(str(exc))
    if student is None:
        raise not_found("Student not found")
    return {"success": True, "student": student}


@router.post("/add-student")
def add_student(payload: dict[str, Any] = Body(...)) -> dict[str, object]:
    try:
        student = students.add_student(payload)
    except ValueError as exc:
        raise bad_request(str(exc))
    return {"success": True, "student": student}


@router.post("/remove-student")
def remove_student(payload: dict[str, Any] = Body(...)) -> dict[str, object]:
    student_id = payload.get("studentId") or payload.get("student_id")
    if not student_id:
        raise bad_request("studentId is required")
    if not students.remove_student(str(student_id)):
        raise not_found("Student not found")
    return {"success": True}


@router.post("/update-student")
def update_student(payload: dict[str, Any] = Body(...)) -> dict[str, object]:
    student_id = payload.get("studentId") or payload.get("student_id")
    if not student_id:
        raise bad_request("studentId is required")
    data = payload.get("data")
    if data is None:
        data = {key: value for key, value in payload.items() if key not in {"studentId", "student_id"}}
    if not isinstance(data, dict):
        raise bad_request("data must be an object")
    try:
        student = students.update_student(str(student_id), data)
    except ValueError as exc:
        raise bad_request(str(exc))
    if student is None:
        raise not_found("Student not found")
    return {"success": True, "student": student}
