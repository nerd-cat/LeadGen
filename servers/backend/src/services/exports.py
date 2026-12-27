from __future__ import annotations

import csv
import io
import json
from typing import Any, cast

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from . import attendance, students
from .common import today_string

STUDENT_CSV_HEADERS = [
    "student_id",
    "name",
    "grade",
    "className",
    "role",
    "batch",
    "phone",
    "whatsapp_no",
    "email",
    "specialRoles",
    "notes",
    "fingerprint1",
    "fingerprint2",
    "fingerprint3",
    "fingerprint4",
]

SUMMARY_HEADERS = [
    "student_id",
    "name",
    "grade",
    "className",
    "totalSchoolDays",
    "presentDays",
    "absentDays",
    "onTimeDays",
    "lateDays",
    "presencePercentage",
    "absencePercentage",
    "onTimePercentage",
    "latePercentage",
]


def _csv_response_text(headers: list[str], rows: list[list[object]]) -> str:
    buffer = io.StringIO()
    writer = csv.writer(buffer, lineterminator="\n")
    writer.writerow(headers)
    writer.writerows(rows)
    return buffer.getvalue()


def student_data_csv() -> str:
    rows: list[list[object]] = []
    for student in students.list_students(date_text=today_string()):
        contact = cast(dict[str, object], student["contact"])
        fingerprints = cast(list[str], student["fingerprints"])
        rows.append(
            [
                student["student_id"],
                student["name"],
                student["grade"],
                student["className"],
                student.get("role") or "",
                student.get("batch") or "",
                contact.get("phone") or "",
                contact.get("whatsapp") or "",
                contact.get("email") or "",
                student.get("specialRoles") or "",
                student.get("notes") or "",
                fingerprints[0],
                fingerprints[1],
                fingerprints[2],
                fingerprints[3],
            ]
        )
    return _csv_response_text(STUDENT_CSV_HEADERS, rows)


def student_data_json() -> dict[str, object]:
    return {
        "success": True,
        "students": students.list_students(date_text=today_string()),
    }


def _normalize_csv_row(raw: dict[str, Any]) -> dict[str, object]:
    normalized = {
        str(key or "")
        .strip()
        .lstrip("\ufeff")
        .lower()
        .replace(" ", "_"): (value if value is not None else "")
        for key, value in raw.items()
    }

    def pick(*keys: str) -> str:
        for key in keys:
            if key in normalized and str(normalized[key]).strip() != "":
                return str(normalized[key]).strip()
        return ""

    fingerprint_values: list[str] = []
    raw_fingerprints = pick("fingerprints")
    if raw_fingerprints.startswith("["):
        try:
            parsed = json.loads(raw_fingerprints)
            if isinstance(parsed, list):
                fingerprint_values = [str(item or "") for item in parsed[:4]]
        except ValueError:
            fingerprint_values = []
    for index in range(1, 5):
        fingerprint = pick(f"fingerprint{index}", f"fingerprint_{index}")
        if index <= len(fingerprint_values) and not fingerprint:
            fingerprint = fingerprint_values[index - 1]
        fingerprint_values.append(fingerprint)
    while len(fingerprint_values) < 4:
        fingerprint_values.append("")

    payload: dict[str, object] = {
        "student_id": pick("student_id", "studentid", "id"),
        "name": pick("name"),
        "grade": pick("grade"),
        "className": pick("classname", "class_name", "class"),
        "role": pick("role"),
        "batch": pick("batch", "bach"),
        "phone": pick("phone", "phone_number"),
        "whatsapp_no": pick("whatsapp_no", "whatsapp"),
        "email": pick("email"),
        "specialRoles": pick("specialroles", "special_roles"),
        "notes": pick("notes"),
        "fingerprint1": fingerprint_values[0],
        "fingerprint2": fingerprint_values[1],
        "fingerprint3": fingerprint_values[2],
        "fingerprint4": fingerprint_values[3],
    }
    if not payload["student_id"]:
        payload.pop("student_id")
    return payload


def parse_student_csv(csv_content: str) -> list[dict[str, object]]:
    text = str(csv_content or "").lstrip("\ufeff")
    reader = csv.DictReader(io.StringIO(text))
    return [_normalize_csv_row(dict(row)) for row in reader]


def parse_student_json(json_content: str | list[object] | dict[str, object]) -> list[dict[str, object]]:
    data: object = json_content
    if isinstance(json_content, str):
        data = json.loads(json_content) if json_content.strip() else []
    if isinstance(data, dict):
        if isinstance(data.get("students"), list):
            data = data["students"]
        elif isinstance(data.get("data"), list):
            data = data["data"]
        elif "name" in data:
            data = [data]
        else:
            data = []
    if not isinstance(data, list):
        raise ValueError("JSON must contain a list of students")
    return [item for item in data if isinstance(item, dict)]


def import_students_csv(csv_content: str) -> int:
    return students.import_students(parse_student_csv(csv_content))


def import_students_json(json_content: str | list[object] | dict[str, object]) -> int:
    return students.import_students(parse_student_json(json_content))


def attendance_history_json() -> dict[str, object]:
    records = attendance.all_attendance_records()
    names = {str(student["student_id"]): str(student["name"]) for student in students.list_students(date_text=today_string())}
    formatted = []
    for record in records:
        item: dict[str, object] = {
            "student_id": record["student_id"],
            "studentId": record["student_id"],
            "name": names.get(str(record["student_id"]), ""),
            "date": record["date"],
            "status": record["status"],
        }
        if record.get("check_in_time"):
            item["checkInTime"] = record["check_in_time"]
        formatted.append(item)
    return {
        "success": True,
        "attendanceHistory": formatted,
        "records": formatted,
        "schoolDays": attendance.all_school_days(),
    }


def detailed_attendance_csv() -> str:
    names = {str(student["student_id"]): student for student in students.list_students(date_text=today_string())}
    rows = []
    for record in attendance.all_attendance_records():
        student = names.get(str(record["student_id"]), {})
        rows.append(
            [
                record["student_id"],
                student.get("name") or "",
                student.get("grade") or "",
                student.get("className") or "",
                record["date"],
                record["status"],
                record.get("check_in_time") or "",
            ]
        )
    return _csv_response_text(
        ["student_id", "name", "grade", "className", "date", "status", "checkInTime"],
        rows,
    )


def _summary_rows(only_student_id: str | None = None) -> list[list[object]]:
    all_students = students.list_students(date_text=today_string())
    rows = []
    for student in all_students:
        if only_student_id is not None and student["student_id"] != only_student_id:
            continue
        summary = cast(dict[str, int], student["summary"])
        rows.append(
            [
                student["student_id"],
                student["name"],
                student["grade"],
                student["className"],
                summary["totalSchoolDays"],
                summary["presentDays"],
                summary["absentDays"],
                summary["onTimeDays"],
                summary["lateDays"],
                summary["presencePercentage"],
                summary["absencePercentage"],
                summary["onTimePercentage"],
                summary["latePercentage"],
            ]
        )
    return rows


def attendance_summary_csv(student_id: str | None = None) -> str:
    return _csv_response_text(SUMMARY_HEADERS, _summary_rows(student_id))


def _pdf_bytes(title: str, headers: list[str], rows: list[list[object]], *, landscape_mode: bool = True) -> bytes:
    buffer = io.BytesIO()
    page_size = landscape(A4) if landscape_mode else A4
    document = SimpleDocTemplate(
        buffer,
        pagesize=page_size,
        leftMargin=0.35 * inch,
        rightMargin=0.35 * inch,
        topMargin=0.4 * inch,
        bottomMargin=0.4 * inch,
    )
    styles = getSampleStyleSheet()
    story: list[object] = [Paragraph(title, styles["Title"]), Spacer(1, 0.15 * inch)]
    data = [[str(cell) for cell in headers]]
    for row in rows:
        data.append([str(cell) for cell in row])
    table = Table(data, repeatRows=1)
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1f2937")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.whitesmoke),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 7),
                ("GRID", (0, 0), (-1, -1), 0.25, colors.grey),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f3f4f6")]),
            ]
        )
    )
    story.append(table)
    document.build(story)
    return buffer.getvalue()


def student_data_pdf() -> bytes:
    headers = ["Student ID", "Name", "Grade", "Class", "Role", "Phone", "Email"]
    rows = []
    for student in students.list_students(date_text=today_string()):
        contact = cast(dict[str, object], student["contact"])
        rows.append(
            [
                student["student_id"],
                student["name"],
                student["grade"],
                student["className"],
                student.get("role") or "",
                contact.get("phone") or "",
                contact.get("email") or "",
            ]
        )
    return _pdf_bytes("Student Data", headers, rows)


def attendance_summary_pdf() -> bytes:
    return _pdf_bytes(
        "Attendance Summary",
        [
            "Student ID",
            "Name",
            "Grade",
            "Class",
            "Total Days",
            "Present",
            "Absent",
            "On Time",
            "Late",
            "Presence %",
            "Absence %",
            "On Time %",
            "Late %",
        ],
        _summary_rows(),
    )


def student_attendance_summary_pdf(student_id: str) -> bytes:
    rows = _summary_rows(student_id)
    return _pdf_bytes(
        "Student Attendance Summary",
        [
            "Student ID",
            "Name",
            "Grade",
            "Class",
            "Total Days",
            "Present",
            "Absent",
            "On Time",
            "Late",
            "Presence %",
            "Absence %",
            "On Time %",
            "Late %",
        ],
        rows,
    )
