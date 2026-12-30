# Repository Agent Instructions

Read `PROGRESS.md` before starting work. It is the append-only handoff record of what has been done, what is in progress, and what to do next.

## Mandatory workflow
1. Break work into small, atomic steps (ideally one file or one coherent change per step).
2. Verify each step with the relevant command (`bun run typecheck`, `bun run build`, `uv run mypy .`, or a targeted smoke check).
3. Stage only intended files and commit immediately with a short conventional message (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`). Do not lump unrelated changes.
4. After each committed step, append an entry to `PROGRESS.md` with the commit hash, what changed, verification, and the next action; commit that log update separately.
5. Preserve unrelated working-tree state (for example generated `next-env.d.ts` changes) unless explicitly asked to commit it. Never commit secrets or SQLite databases.
6. If interrupted or rate-limited, leave `PROGRESS.md` current so another agent can resume exactly where you stopped.

## Project constraints
- The backend is a from-scratch FastAPI service in `servers/backend/src` with long polling (`/api/events/poll`), separate SQLite databases (`students.db`, `attendance.db`), and RFC 9562 UUIDv7 `student_id` values.
- Do not read, reuse, port, or reference legacy backend code. Do not reintroduce WebSockets/Socket.IO or numeric student IDs.
- Frontend is Next.js under `servers/frontend/`; see `servers/frontend/AGENTS.md` for frontend-specific conventions.
- Runtime: Bun for frontend (`bun run dev`, `bun run typecheck`, `bun run build`), uv for backend (`uv run --project servers/backend/src ...`).
- Root `package.json` starts the backend with `uv run --project servers/backend/src uvicorn servers.backend.src.fastapi_app:app --host 0.0.0.0 --port 5000 --reload`.
