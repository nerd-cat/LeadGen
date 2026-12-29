from __future__ import annotations

import math
from datetime import date, datetime, time

from ..runtime import settings

VALID_STATUSES = {"on time", "late", "absent"}
STATIC_GRADES = [str(grade) for grade in range(6, 14)]
STATIC_CLASSES = ["Bala", "Diri", "Edi", "Guna", "Nena", "Suru", "Viru"]
STATIC_ROLES = [
    "Head Prefect",
    "Deputy Head Prefect",
    "Super Senior Prefect",
    "Senior Prefect",
    "Junior Prefect",
    "Debate Team Captain",
    "Science Club President",
    "Sports Captain",
]


def js_round(value: float) -> int:
    return int(math.floor(value + 0.5))


def normalize_status(value: object) -> str | None:
    if value is None:
        return None
    text = str(value).strip().lower().replace("_", " ")
    if text in {"ontime", "on time", "present"}:
        return "on time"
    if text == "late":
        return "late"
    if text == "absent":
        return "absent"
    return None


def parse_date(value: object) -> date:
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    text = str(value or "").strip()
    if not text:
        raise ValueError("Date is required")
    return date.fromisoformat(text[:10])


def date_string(value: object) -> str:
    return parse_date(value).isoformat()


def today_string() -> str:
    return settings.today().isoformat()


def localize(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=settings.timezone)
    return value.astimezone(settings.timezone)


def is_weekend(date_text: str) -> bool:
    return parse_date(date_text).weekday() >= 5


def month_bounds(month: str) -> tuple[str, str]:
    text = str(month or "").strip()
    if len(text) != 7 or text[4] != "-":
        raise ValueError("month must be in YYYY-MM format")
    year = int(text[:4])
    month_num = int(text[5:7])
    if month_num < 1 or month_num > 12:
        raise ValueError("month must be in YYYY-MM format")
    start = date(year, month_num, 1)
    if month_num == 12:
        end = date(year + 1, 1, 1)
    else:
        end = date(year, month_num + 1, 1)
    return start.isoformat(), end.isoformat()


def parse_check_in(value: object, date_text: str | None = None) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    if not text:
        return None
    if date_text and (len(text) <= 8 or "T" not in text and "-" not in text and " " not in text):
        base_date = date.fromisoformat(date_text[:10])
        try:
            parsed_time = time.fromisoformat(text)
        except ValueError:
            return None
        return datetime.combine(base_date, parsed_time).isoformat(timespec="seconds")
    try:
        parsed = datetime.fromisoformat(text.replace("Z", "+00:00"))
    except ValueError:
        if date_text:
            try:
                parsed_time = time.fromisoformat(text)
                return datetime.combine(date.fromisoformat(date_text[:10]), parsed_time).isoformat(timespec="seconds")
            except ValueError:
                return None
        return None
    if parsed.tzinfo is not None:
        parsed = localize(parsed).replace(tzinfo=None)
    return parsed.isoformat(timespec="seconds")


def check_in_datetime(value: object, date_text: str | None = None) -> datetime | None:
    normalized = parse_check_in(value, date_text)
    if not normalized:
        return None
    try:
        return datetime.fromisoformat(normalized)
    except ValueError:
        return None


def check_in_epoch_ms(value: object, date_text: str | None = None) -> int | None:
    parsed = check_in_datetime(value, date_text)
    if not parsed:
        return None
    return int(localize(parsed).timestamp() * 1000)


def arrival_fields(value: object, date_text: str | None = None) -> dict[str, object]:
    parsed = check_in_datetime(value, date_text)
    if not parsed:
        return {"arrival_ts": None, "arrival_minutes": None, "arrival_local": None}
    localized = localize(parsed)
    return {
        "arrival_ts": int(localized.timestamp()),
        "arrival_minutes": parsed.hour * 60 + parsed.minute,
        "arrival_local": parsed.strftime("%H:%M"),
    }


def history_record(date_text: str, status: str, check_in_time: str | None) -> dict[str, object]:
    record: dict[str, object] = {"date": date_text, "status": status}
    if check_in_time:
        record["checkInTime"] = check_in_time
    return record


def attendance_summary(records: list[dict[str, object]], school_days: set[str]) -> dict[str, int]:
    total = len(school_days)
    if total == 0:
        return {
            "totalSchoolDays": 0,
            "presentDays": 0,
            "absentDays": 0,
            "onTimeDays": 0,
            "lateDays": 0,
            "presencePercentage": 0,
            "absencePercentage": 0,
            "onTimePercentage": 0,
            "latePercentage": 0,
        }
    relevant = [record for record in records if record.get("date") in school_days]
    on_time = sum(1 for record in relevant if record.get("status") == "on time")
    late = sum(1 for record in relevant if record.get("status") == "late")
    present = on_time + late
    absent = max(0, total - present)
    presence_percentage = js_round((present / total) * 100)
    absence_percentage = 100 - presence_percentage
    on_time_percentage = js_round((on_time / present) * 100) if present > 0 else 0
    late_percentage = js_round((late / present) * 100) if present > 0 else 0
    return {
        "totalSchoolDays": total,
        "presentDays": present,
        "absentDays": absent,
        "onTimeDays": on_time,
        "lateDays": late,
        "presencePercentage": presence_percentage,
        "absencePercentage": absence_percentage,
        "onTimePercentage": on_time_percentage,
        "latePercentage": late_percentage,
    }
