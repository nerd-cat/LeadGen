from __future__ import annotations

import os
import re
import sqlite3
import tempfile
from datetime import datetime
from pathlib import Path

from ..config import settings
from ..db import init_db


def _data_directory(data_type: str) -> Path:
    if data_type == "students":
        return settings.students_backup_dir
    if data_type == "attendance":
        return settings.attendance_backup_dir
    raise ValueError("dataType must be 'students' or 'attendance'")


def _source_db(data_type: str) -> Path:
    if data_type == "students":
        return settings.students_db_path
    if data_type == "attendance":
        return settings.attendance_db_path
    raise ValueError("dataType must be 'students' or 'attendance'")


def _safe_filename(data_type: str, filename: str) -> Path:
    directory = _data_directory(data_type).resolve()
    name = str(filename or "")
    if not name or name in {".", ".."} or Path(name).name != name or "/" in name or "\\" in name:
        raise ValueError("Invalid backup filename")
    path = (directory / name).resolve()
    if path.parent != directory:
        raise ValueError("Invalid backup filename")
    return path


def _sanitize_timestamp(timestamp: str | None) -> str:
    value = str(timestamp or "").strip() or datetime.now().strftime("%Y-%m-%dT%H-%M-%S")
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "-", value).strip("-")
    return cleaned or datetime.now().strftime("%Y-%m-%dT%H-%M-%S")


def _copy_sqlite(source: Path, destination: Path) -> None:
    source_connection = sqlite3.connect(f"file:{source}?mode=ro", uri=True)
    destination_connection = sqlite3.connect(destination)
    try:
        source_connection.backup(destination_connection)
    finally:
        source_connection.close()
        destination_connection.close()


def create_backup(data_type: str, timestamp: str | None, is_frozen: bool) -> str:
    directory = _data_directory(data_type)
    directory.mkdir(parents=True, exist_ok=True)
    source = _source_db(data_type)
    if not source.exists():
        init_db()
    stamp = _sanitize_timestamp(timestamp)
    suffix = "-FROZEN" if is_frozen else ""
    filename = f"{stamp}-{data_type}-data-backup{suffix}.db"
    target = _safe_filename(data_type, filename)
    if target.exists():
        target.unlink()
    _copy_sqlite(source, target)
    return filename


def list_backups(data_type: str) -> list[str]:
    directory = _data_directory(data_type)
    directory.mkdir(parents=True, exist_ok=True)
    files = [
        path.name
        for path in directory.iterdir()
        if path.is_file() and not path.name.startswith(".")
    ]
    return sorted(files, reverse=True)


def restore_backup(data_type: str, filename: str) -> None:
    source = _safe_filename(data_type, filename)
    if not source.is_file():
        raise FileNotFoundError("Backup not found")
    destination = _source_db(data_type)
    destination.parent.mkdir(parents=True, exist_ok=True)
    _copy_sqlite(source, destination)
    init_db()


def get_backup_path(data_type: str, filename: str) -> Path:
    path = _safe_filename(data_type, filename)
    if not path.is_file():
        raise FileNotFoundError("Backup not found")
    return path


def delete_backup(data_type: str, filename: str) -> None:
    path = _safe_filename(data_type, filename)
    if not path.is_file():
        raise FileNotFoundError("Backup not found")
    path.unlink()


def delete_all_backups() -> None:
    for directory in (settings.students_backup_dir, settings.attendance_backup_dir):
        directory.mkdir(parents=True, exist_ok=True)
        for path in directory.iterdir():
            if path.is_file():
                path.unlink()


def replace_database_from_bytes(data_type: str, content: bytes) -> None:
    if not content.startswith(b"SQLite format 3\x00"):
        raise ValueError("Uploaded file is not a SQLite database")
    destination = _source_db(data_type)
    destination.parent.mkdir(parents=True, exist_ok=True)
    temp_path: Path | None = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=".db") as temp_file:
            temp_file.write(content)
            temp_path = Path(temp_file.name)
        validation_connection = sqlite3.connect(f"file:{temp_path}?mode=ro", uri=True)
        try:
            check = validation_connection.execute("PRAGMA integrity_check").fetchone()
            if not check or str(check[0]).lower() != "ok":
                raise ValueError("Uploaded SQLite database is invalid")
            required_table = "students" if data_type == "students" else "attendance_records"
            found = validation_connection.execute(
                "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?",
                (required_table,),
            ).fetchone()
            if found is None:
                raise ValueError(f"Uploaded database is not a valid {data_type} database")
        finally:
            validation_connection.close()
        _copy_sqlite(temp_path, destination)
        init_db()
    finally:
        if temp_path is not None:
            try:
                os.unlink(temp_path)
            except OSError:
                pass
