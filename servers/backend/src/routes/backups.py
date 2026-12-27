from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Body, HTTPException, Request
from fastapi.responses import FileResponse

from ..services import backups, events
from ._utils import bad_request

router = APIRouter(prefix="/api", tags=["backups"])


@router.get("/list-backups")
def list_backups() -> dict[str, object]:
    return {
        "success": True,
        "students": backups.list_backups("students"),
        "attendance": backups.list_backups("attendance"),
    }


@router.post("/create-backup")
def create_backup(payload: dict[str, Any] = Body(...)) -> dict[str, object]:
    data_type = str(payload.get("dataType") or payload.get("data_type") or "")
    is_frozen_value = payload.get("isFrozen", payload.get("is_frozen", False))
    is_frozen = is_frozen_value if isinstance(is_frozen_value, bool) else str(is_frozen_value).lower() in {"1", "true", "yes"}
    try:
        filename = backups.create_backup(data_type, payload.get("timestamp"), is_frozen)
    except ValueError as exc:
        raise bad_request(str(exc))
    events.publish_event(
        "backups_changed",
        {"type": "backups_changed", "dataType": data_type, "filename": filename},
    )
    return {"success": True, "filename": filename}


@router.post("/restore-backup")
def restore_backup(payload: dict[str, Any] = Body(...)) -> dict[str, object]:
    data_type = str(payload.get("dataType") or payload.get("data_type") or "")
    filename = str(payload.get("filename") or "")
    try:
        backups.restore_backup(data_type, filename)
    except ValueError as exc:
        raise bad_request(str(exc))
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Backup not found")
    events.publish_event(
        "backups_changed",
        {"type": "backups_changed", "dataType": data_type, "filename": filename},
    )
    if data_type == "students":
        events.publish_event("students_refreshed", {"type": "students_refreshed", "affectedIds": []})
    else:
        events.publish_event("attendance_db_changed", {"type": "attendance_db_changed", "affectedIds": []})
    return {"success": True}


@router.post("/download-backup")
def download_backup(payload: dict[str, Any] = Body(...)) -> FileResponse:
    data_type = str(payload.get("dataType") or payload.get("data_type") or "")
    filename = str(payload.get("filename") or "")
    try:
        path = backups.get_backup_path(data_type, filename)
    except ValueError as exc:
        raise bad_request(str(exc))
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Backup not found")
    return FileResponse(path, media_type="application/x-sqlite3", filename=path.name)


@router.post("/delete-backup")
def delete_backup(payload: dict[str, Any] = Body(...)) -> dict[str, object]:
    data_type = str(payload.get("dataType") or payload.get("data_type") or "")
    filename = str(payload.get("filename") or "")
    try:
        backups.delete_backup(data_type, filename)
    except ValueError as exc:
        raise bad_request(str(exc))
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Backup not found")
    events.publish_event(
        "backups_changed",
        {"type": "backups_changed", "dataType": data_type, "filename": filename},
    )
    return {"success": True}


@router.post("/delete-all-backups")
def delete_all_backups() -> dict[str, object]:
    backups.delete_all_backups()
    events.publish_event("backups_changed", {"type": "backups_changed"})
    return {"success": True}


@router.post("/upload-studentdata-db")
async def upload_student_db(request: Request) -> dict[str, object]:
    return await _handle_db_upload(request, "students")


@router.post("/upload-attendance-db")
async def upload_attendance_db(request: Request) -> dict[str, object]:
    return await _handle_db_upload(request, "attendance")


async def _handle_db_upload(request: Request, data_type: str) -> dict[str, object]:
    content_type = request.headers.get("content-type", "")
    if "multipart/form-data" not in content_type:
        raise bad_request("multipart/form-data upload is required")
    form = await request.form()
    uploaded = form.get("file")
    if uploaded is None or not hasattr(uploaded, "read"):
        raise bad_request("file is required")
    content = await uploaded.read()
    try:
        backups.replace_database_from_bytes(data_type, content)
    except ValueError as exc:
        raise bad_request(str(exc))
    if data_type == "students":
        events.publish_event("students_refreshed", {"type": "students_refreshed", "affectedIds": []})
    else:
        events.publish_event("attendance_db_changed", {"type": "attendance_db_changed", "affectedIds": []})
    return {"success": True, "message": f"{data_type} database uploaded successfully"}
