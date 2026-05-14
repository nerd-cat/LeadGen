# LeadGen FastAPI Conversion Record

## Progress Checklist
- [x] Research current backend architecture <!-- id: 0 -->
- [x] Identify non-FastAPI endpoints and logic <!-- id: 1 -->
- [x] Map out conversion strategy <!-- id: 2 -->
- [x] Migrating state management (tokens, sessions, events) <!-- id: 6 -->
- [x] Port remaining endpoints from `app.py` to `fastapi_main.py` (Part 1: Auth/Attendance/Scan) <!-- id: 7 -->
- [ ] Port remaining endpoints from `app.py` to `fastapi_main.py` (Part 2: Students/History) <!-- id: 9 -->
- [ ] Port remaining endpoints from `api_endpoints.py` to `fastapi_main.py` <!-- id: 8 -->
- [ ] Consolidate backend into a single FastAPI application <!-- id: 3 -->
- [ ] Update frontend to point to the new FastAPI backend <!-- id: 4 -->
- [ ] Verify functionality and fix any issues <!-- id: 5 -->

## Findings
- Backend is currently a hybrid: FastAPI serves some routes, and Flask acts as a fallback via `WSGIMiddleware`.
- `app.py` (Flask) contains 38+ routes and core state management (sessions, events).
- `fastapi_main.py` already has many routes but still depends on `app.py` for logic and state.
- Frontend uses long-polling (`/api/events/poll`), so real WebSocket support is not a high priority for the initial conversion.
- Key components to migrate from `app.py`:
    - `connected_sids`, `authenticated_sessions` (state)
    - `wait_for_events` (long-polling logic)
    - `validate_http_token` (auth)
    - `compute_static_filters_from_db` (logic)
    - Remaining 10+ routes in `app.py` and 20+ in `api_endpoints.py`.

## Strategy
1.  **Phase 1: State & Auth Migration**: Move session management and token validation to a new `servers/backend/src/state.py` or similar.
2.  **Phase 2: Core Logic Migration**: Move `wait_for_events` and event queue logic to `state.py` or `utils.py`.
3.  **Phase 3: Endpoint Porting**: Iteratively move endpoints from `app.py` and `api_endpoints.py` to `fastapi_main.py`.
4.  **Phase 4: Cleanup**: Remove Flask, `WSGIMiddleware`, and legacy files.

## Status Log
### 2026-05-14
- Initialized `RECORD.md`.
- Researched current hybrid architecture.
- Identified dependencies between FastAPI and Flask apps.
- Formulated migration strategy.
