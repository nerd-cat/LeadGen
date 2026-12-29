from __future__ import annotations

import os
import warnings
from dataclasses import dataclass, field
from datetime import date, datetime
from pathlib import Path
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

_DEFAULT_TIMEZONE = "Asia/Colombo"


def _env_path(name: str, default: Path) -> Path:
    value = os.getenv(name)
    return Path(value).expanduser().resolve() if value else default


def _env_list(name: str, default: list[str]) -> list[str]:
    value = os.getenv(name)
    if not value:
        return default
    return [item.strip() for item in value.split(",") if item.strip()]


def _resolve_timezone() -> str:
    name = (os.getenv("LEADGEN_TIMEZONE") or os.getenv("TZ") or _DEFAULT_TIMEZONE).strip()
    try:
        ZoneInfo(name)
    except (ZoneInfoNotFoundError, ValueError):
        warnings.warn(f"Invalid timezone {name!r}; falling back to {_DEFAULT_TIMEZONE}", stacklevel=2)
        return _DEFAULT_TIMEZONE
    return name


@dataclass(frozen=True)
class RuntimeSettings:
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
    def from_env(cls) -> "RuntimeSettings":
        backend_dir = Path(__file__).resolve().parent.parent
        data_dir = _env_path("LEADGEN_DATA_DIR", backend_dir / "database")
        backup_dir = _env_path("LEADGEN_BACKUP_DIR", backend_dir / "backups")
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
            timezone_name=_resolve_timezone(),
        )

    def ensure_directories(self) -> None:
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.backup_dir.mkdir(parents=True, exist_ok=True)
        self.students_backup_dir.mkdir(parents=True, exist_ok=True)
        self.attendance_backup_dir.mkdir(parents=True, exist_ok=True)


settings = RuntimeSettings.from_env()
