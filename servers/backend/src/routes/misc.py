from __future__ import annotations

from fastapi import APIRouter

from ..services import events, students

router = APIRouter(prefix="/api", tags=["misc"])


@router.get("/static-filters")
def static_filters() -> dict[str, object]:
    values = students.static_filter_values()
    return {
        "success": True,
        **values,
        "availableGrades": values["grades"],
        "availableClasses": values["classes"],
        "availableRoles": values["roles"],
    }


@router.get("/server/connections")
def server_connections() -> dict[str, object]:
    total, authenticated = events.connection_stats()
    return {"success": True, "total": total, "authenticated": authenticated}
