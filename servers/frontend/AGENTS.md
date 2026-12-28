# Frontend Agent Instructions

This file is the project policy for work under `servers/frontend/`. It replaces any generated Next.js agent notice; ignore generated blocks if they reappear and restore this policy.

## Start here
1. Read `PROGRESS.md` at the repo root before making changes. It records completed work, current state, and the next action.
2. Work on one discrete step at a time. Do not bundle unrelated fixes.
3. Verify each step, stage only intended files, and commit immediately with a short conventional message (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`).
4. After committing a step, append a brief entry to `PROGRESS.md` (what changed, verification, next action) and commit that log update separately.
5. Preserve unrelated working-tree changes unless the user explicitly asks to commit them. Never commit secrets, `.db` files, or generated files by accident.
6. If you get rate-limited or stop mid-task, leave `PROGRESS.md` accurate so another agent can resume without guessing.

## Architecture contract
- Canonical student identity is the 40-character lowercase SHA-1 hex string `student_id`. Keep it as `string` everywhere; never coerce to `number`.
- Backend is a fresh FastAPI implementation in `servers/backend/src`, served by Uvicorn on port 5000. Do not read, port, or reference legacy backend code.
- Real-time updates use HTTP long polling (`GET /api/events/poll?since=<id>&timeout=25`) via `src/lib/sync-client.ts`. There is no WebSocket/Socket.IO layer.
- Next.js rewrites `/api/:path*` to `BACKEND_URL` (default `http://localhost:5000`). `/api/client-logs` and `/api/config` are local Next.js routes.
- Separate SQLite databases live under `servers/backend/database/` (`students.db`, `attendance.db`); action and auth logs are stored in `students.db`. They are gitignored.

## Frontend conventions
- Stack: Next.js 16.5.3 App Router, React 19, TypeScript, Tailwind CSS, Radix UI primitives, Zustand, React Hook Form + Zod, date-fns, Recharts, Framer Motion, lucide-react.
- Student state lives in `src/hooks/use-student-store.ts`; API calls in `src/lib/api-client.ts`; actions in `src/app/actions.ts`; shared types in `src/lib/types.ts`.
- Static school values: grades `6`–`13`, classes `Bala`, `Diri`, `Edi`, `Guna`, `Nena`, `Suru`, `Viru`.
- Run `bun run typecheck` (`tsc --noEmit`) and `bun run build` from `servers/frontend` before finishing UI changes.
- `next-env.d.ts` is generated; do not hand-edit it or include routine dev/build churn in feature commits unless explicitly asked.
