from __future__ import annotations

from ..runtime import settings
from .connections import attendance_connection, students_connection

STUDENTS_SCHEMA = """
CREATE TABLE IF NOT EXISTS students (
    student_id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    grade INTEGER NOT NULL,
    className TEXT NOT NULL,
    role TEXT,
    batch TEXT,
    phone TEXT NOT NULL,
    whatsapp_no TEXT DEFAULT '',
    email TEXT NOT NULL,
    specialRoles TEXT,
    notes TEXT,
    fingerprint1 TEXT DEFAULT '',
    fingerprint2 TEXT DEFAULT '',
    fingerprint3 TEXT DEFAULT '',
    fingerprint4 TEXT DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS student_fingerprints_id (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id TEXT NOT NULL,
    fingerprint TEXT NOT NULL,
    position INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(student_id, position)
);

CREATE TABLE IF NOT EXISTS student_backup_sets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT NOT NULL,
    is_frozen INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS student_backup_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    backup_id INTEGER NOT NULL,
    student_id TEXT NOT NULL,
    name TEXT NOT NULL,
    grade INTEGER NOT NULL,
    className TEXT NOT NULL,
    role TEXT,
    batch TEXT,
    phone TEXT NOT NULL,
    whatsapp_no TEXT,
    email TEXT NOT NULL,
    specialRoles TEXT,
    notes TEXT,
    fingerprint1 TEXT DEFAULT '',
    fingerprint2 TEXT DEFAULT '',
    fingerprint3 TEXT DEFAULT '',
    fingerprint4 TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS action_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp TEXT NOT NULL,
    action TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS auth_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS passwords (
    role TEXT PRIMARY KEY,
    password TEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
"""

ATTENDANCE_SCHEMA = """
CREATE TABLE IF NOT EXISTS attendance_records (
    student_id TEXT NOT NULL,
    date TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('on time', 'late', 'absent')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    check_in_time TEXT,
    PRIMARY KEY (student_id, date)
);

CREATE TABLE IF NOT EXISTS school_days (
    date TEXT PRIMARY KEY,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS attendance_backup_sets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT NOT NULL,
    is_frozen INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS attendance_backup_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    backup_id INTEGER NOT NULL,
    student_id TEXT NOT NULL,
    date TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('on time', 'late', 'absent'))
);
"""


def init_db() -> None:
    settings.ensure_directories()
    with students_connection() as connection:
        connection.execute("PRAGMA journal_mode = WAL")
        connection.executescript(STUDENTS_SCHEMA)
        for role, password in settings.default_passwords.items():
            connection.execute(
                "INSERT OR IGNORE INTO passwords (role, password) VALUES (?, ?)",
                (role, password),
            )
    with attendance_connection() as connection:
        connection.execute("PRAGMA journal_mode = WAL")
        connection.executescript(ATTENDANCE_SCHEMA)
    from ..services.student_ids import migrate_legacy_student_ids

    migrate_legacy_student_ids()
