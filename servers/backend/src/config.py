from __future__ import annotations

import os
import re
import warnings
from dataclasses import dataclass, field
from datetime import date, datetime
from pathlib import Path
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

_COMPOSE_FILES = ("docker-compose.yml", "docker-compose.yaml", "compose.yml", "compose.yaml")
_DEFAULT_TIMEZONE = "Asia/Colombo"


def _env_path(name: str, default: Path) -> Path:
    value = os.getenv(name)
    return Path(value).expanduser().resolve() if value else default


def _env_list(name: str, default: list[str]) -> list[str]:
    value = os.getenv(name)
    if not value:
        return default
    return [item.strip() for item in value.split(",") if item.strip()]


def _clean_scalar(value: str) -> str:
    return value.strip().strip('"').strip("'").strip()


def _environment_entry(text: str) -> tuple[str, str] | None:
    item = text.strip()
    if item.startswith("- "):
        item = item[2:].strip()
    if "=" in item:
        key, value = item.split("=", 1)
    elif ":" in item:
        key, value = item.split(":", 1)
    else:
        return None
    key = _clean_scalar(key)
    value = _clean_scalar(value)
    return (key, value) if key and value else None


def _compose_timezone(path: Path) -> str | None:
    try:
        lines = path.read_text(encoding="utf-8").splitlines()
    except OSError:
        return None
    section: str | None = None
    service: str | None = None
    service_indent = 0
    environment_indent: int | None = None
    found: dict[str, str] = {}
    for raw in lines:
        line = raw.split("#", 1)[0].rstrip()
        if not line.strip():
            continue
        indent = len(line) - len(line.lstrip(" "))
        stripped = line.strip()
        if indent == 0 and stripped.endswith(":"):
            section = stripped[:-1].strip()
            service = None
            environment_indent = None
            continue
        if section != "services":
            continue
        if environment_indent is not None and indent <= environment_indent:
            environment_indent = None
        if service is None or indent <= service_indent:
            if indent >= 2 and stripped.endswith(":") and not stripped.startswith("-"):
                service = stripped[:-1].strip().strip('"').strip("'")
                service_indent = indent
                environment_indent = None
            continue
        if stripped == "environment:" or stripped.startswith("environment: "):
            environment_indent = indent
            inline = stripped.partition(":")[2].strip()
            if inline.startswith("[") and inline.endswith("]"):
                for part in inline[1:-1].split(","):
                    entry = _environment_entry(part)
                    if entry and entry[0] in {"TZ", "LEADGEN_TIMEZONE"}:
                        found[service] = entry[1]
            continue
        if environment_indent is not None and indent > environment_indent:
            entry = _environment_entry(stripped)
            if entry and entry[0] in {"TZ", "LEADGEN_TIMEZONE"}:
                found[service] = entry[1]
    for preferred in ("backend", "api", "server"):
        if preferred in found:
            return found[preferred]
    return next(iter(found.values()), None)


def _resolve_timezone(compose_path: Path | None) -> str:
    candidates = [
        os.getenv("LEADGEN_TIMEZONE"),
        _compose_timezone(compose_path) if compose_path else None,
        _DEFAULT_TIMEZONE,
    ]
    name = next((_clean_scalar(value) for value in candidates if value and _clean_scalar(value)), _DEFAULT_TIMEZONE)
    try:
        ZoneInfo(name)
    except (ZoneInfoNotFoundError, ValueError):
        warnings.warn(f"Invalid timezone {name!r}; falling back to {_DEFAULT_TIMEZONE}", stacklevel=2)
        return _DEFAULT_TIMEZONE
    return name


def _compose_path(backend_dir: Path) -> Path | None:
    override = os.getenv("LEADGEN_COMPOSE_FILE")
    candidates = [Path(override).expanduser().resolve()] if override else [
        backend_dir.parent.parent / name for name in _COMPOSE_FILES
    ]
    return next((path for path in candidates if path.is_file()), None)


@dataclass(frozen=True)
class Settings:
    backend_dir: Path
    data_dir: Path
    students_db_path: Path
    attendance_db_path: Path
    backup_dir: Path
    students_backup_dir: Path
    attendance_backup_dir: Path
    cors_origins: list[str] = field(default_factory=list)
    default_passwords: dict[str, str] = field(default_factory=dict)
    token_secret: str = "leadgen-local-secret"
    token_ttl_seconds: int = 60 * 60 * 12
    poll_timeout_seconds: float = 25.0
    poll_interval_seconds: float = 0.15
    late_cutoff_hour: int = 7
    late_cutoff_minute: int = 15
    timezone_name: str = _DEFAULT_TIMEZONE

    @property
    def timezone(self) -> ZoneInfo:
        return ZoneInfo(self.timezone_name)

    def now(self) -> datetime:
        return datetime.now(self.timezone)

    def today(self) -> date:
        return self.now().date()

    @classmethod
    def from_env(cls) -> "Settings":
        backend_dir = Path(__file__).resolve().parent.parent
        data_dir = _env_path("LEADGEN_DATA_DIR", backend_dir / "database")
        backup_dir = _env_path("LEADGEN_BACKUP_DIR", backend_dir / "backups")
        compose_path = _compose_path(backend_dir)
        return cls(
            backend_dir=backend_dir,
            data_dir=data_dir,
            students_db_path=_env_path("LEADGEN_STUDENTS_DB", data_dir / "students.db"),
            attendance_db_path=_env_path("LEADGEN_ATTENDANCE_DB", data_dir / "attendance.db"),
            backup_dir=backup_dir,
            students_backup_dir=_env_path("LEADGEN_STUDENTS_BACKUP_DIR", backup_dir / "students"),
            attendance_backup_dir=_env_path("LEADGEN_ATTENDANCE_BACKUP_DIR", backup_dir / "attendance"),
            cors_origins=_env_list(
                "LEADGEN_CORS_ORIGINS",
                ["http://localhost:9002", "http://127.0.0.1:9002", "http://localhost:3000"],
            ),
            default_passwords={
                "admin": os.getenv("LEADGEN_ADMIN_PASSWORD", "admin"),
                "moderator": os.getenv("LEADGEN_MODERATOR_PASSWORD", "moderator"),
                "dev": os.getenv("LEADGEN_DEV_PASSWORD", "dev"),
            },
            token_secret=os.getenv("LEADGEN_TOKEN_SECRET", "leadgen-local-secret"),
            token_ttl_seconds=int(os.getenv("LEADGEN_TOKEN_TTL_SECONDS", str(60 * 60 * 12))),
            poll_timeout_seconds=float(os.getenv("LEADGEN_POLL_TIMEOUT_SECONDS", "25")),
            poll_interval_seconds=float(os.getenv("LEADGEN_POLL_INTERVAL_SECONDS", "0.15")),
            late_cutoff_hour=int(os.getenv("LEADGEN_LATE_CUTOFF_HOUR", "7")),
            late_cutoff_minute=int(os.getenv("LEADGEN_LATE_CUTOFF_MINUTE", "15")),
            timezone_name=_resolve_timezone(compose_path),
        )

    def ensure_directories(self) -> None:
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.backup_dir.mkdir(parents=True, exist_ok=True)
        self.students_backup_dir.mkdir(parents=True, exist_ok=True)
        self.attendance_backup_dir.mkdir(parents=True, exist_ok=True)


settings = Settings.from_env()
