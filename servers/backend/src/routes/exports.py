from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Body, HTTPException, Request
from fastapi.responses import Response

from ..services import events, exports, students
from ._utils import bad_request, require_optional_authorizer

router = APIRouter(prefix="/api", tags=["exports"])


def _attachment(content: bytes | str, media_type: str, filename: str) -> Response:
    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/download-student-data-csv")
def download_student_csv() -> Response:
    return _attachment(exports.student_data_csv(), "text/csv; charset=utf-8", "student_data.csv")


@router.get("/download-student-data-json")
def download_student_json() -> dict[str, object]:
    return exports.student_data_json()


@router.post("/upload-student-data-csv")
async def upload_student_csv(request: Request) -> dict[str, object]:
    content_type = request.headers.get("content-type", "")
    if "multipart/form-data" in content_type:
        form = await request.form()
        role = form.get("authorizerRole")
        password = form.get("authorizerPassword")
        if role is not None or password is not None:
            require_optional_authorizer({"authorizerRole": role, "authorizerPassword": password})
        uploaded = form.get("file")
        if uploaded is None or not hasattr(uploaded, "read"):
            raise bad_request("file is required")
        raw = await uploaded.read()
        csv_content = raw.decode("utf-8-sig") if isinstance(raw, bytes) else str(raw)
    else:
        try:
            payload = await request.json()
        except Exception:
            raise bad_request("Invalid JSON body")
        if not isinstance(payload, dict):
            raise bad_request("Invalid payload")
        require_optional_authorizer(payload)
        csv_content = str(payload.get("csvContent") or payload.get("content") or "")
    if not csv_content.strip():
        raise bad_request("csvContent is required")
    try:
        count = exports.import_students_csv(csv_content)
    except ValueError as exc:
        raise bad_request(str(exc))
    events.publish_event("students_refreshed", {"type": "students_refreshed", "affectedIds": []})
    return {"success": True, "message": f"Imported {count} students", "imported": count}


@router.post("/upload-student-data-json")
def upload_student_json(payload: dict[str, Any] = Body(...)) -> dict[str, object]:
    require_optional_authorizer(payload)
    json_content = payload.get("jsonContent")
    if json_content is None:
        json_content = payload.get("content")
    if json_content is None:
        raise bad_request("jsonContent is required")
    try:
        count = exports.import_students_json(json_content)
    except (ValueError, TypeError) as exc:
        raise bad_request(str(exc))
    events.publish_event("students_refreshed", {"type": "students_refreshed", "affectedIds": []})
    return {"success": True, "message": f"Imported {count} students", "imported": count}


@router.get("/download-attendance-history-json")
def download_attendance_json() -> dict[str, object]:
    return exports.attendance_history_json()


@router.get("/download-detailed-attendance-history-csv")
def download_detailed_attendance_csv() -> Response:
    return _attachment(
        exports.detailed_attendance_csv(),
        "text/csv; charset=utf-8",
        "detailed_attendance_history.csv",
    )


@router.get("/download-attendance-summary-csv")
def download_attendance_summary_csv() -> Response:
    return _attachment(
        exports.attendance_summary_csv(),
        "text/csv; charset=utf-8",
        "attendance_summary.csv",
    )


@router.post("/download-student-attendance-summary-csv")
def download_student_summary_csv(payload: dict[str, Any] = Body(...)) -> Response:
    student_id = payload.get("studentId") or payload.get("student_id")
    if not student_id:
        raise bad_request("studentId is required")
    if not students.student_exists(str(student_id)):
        raise HTTPException(status_code=404, detail="Student not found")
    return _attachment(
        exports.attendance_summary_csv(str(student_id)),
        "text/csv; charset=utf-8",
        "student_attendance_summary.csv",
    )


@router.get("/download-student-data-pdf")
def download_student_pdf() -> Response:
    return _attachment(exports.student_data_pdf(), "application/pdf", "student_data.pdf")


@router.get("/download-attendance-summary-pdf")
def download_attendance_pdf() -> Response:
    return _attachment(
        exports.attendance_summary_pdf(),
        "application/pdf",
        "attendance_summary.pdf",
    )


@router.post("/download-student-attendance-summary-pdf")
def download_student_summary_pdf(payload: dict[str, Any] = Body(...)) -> Response:
    student_id = payload.get("studentId") or payload.get("student_id")
    if not student_id:
        raise bad_request("studentId is required")
    if not students.student_exists(str(student_id)):
        raise HTTPException(status_code=404, detail="Student not found")
    return _attachment(
        exports.student_attendance_summary_pdf(str(student_id)),
        "application/pdf",
        "student_attendance_summary.pdf",
    )
