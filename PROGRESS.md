# Agent Progress / Handoff Log

Updated: 2026-12-28 (Asia/Colombo)

Purpose: persistent handoff record so any agent can resume exactly where work stopped, including after a rate limit or context reset. Read this file before changing code. Append a new entry after each committed step.

## Current state
- Active user request: smooth the tab bar animation by resolving its visual glitches — complete.
- Unrelated working-tree state: `servers/frontend/AGENTS.md` generated Next.js block left untouched (uncommitted).
- Databases (gitignored, local only): `students.db`, `attendance.db`, and both backup `.db` files migrated to UUIDv7 — 24 students, 48 fingerprint rows, 722 attendance rows (including one live scan on `2026-12-30`); all 793 `student_id` values across live DBs are canonical UUIDv7 with zero SHA-1 remaining.
- Previous request completed: deleted `GEMINI.md`, rewrote `servers/frontend/AGENTS.md` from scratch, added root `AGENTS.md`, and created this `PROGRESS.md`. Each step was committed separately.
- Databases (gitignored, local only): `servers/backend/database/students.db` and `attendance.db` were seeded with fictional data — 24 students, 48 fake fingerprints, 720 attendance records across 30 weekdays (`2026-11-16` through `2026-12-25`). No attendance rows were seeded for `2026-12-28` yet.
- Unrelated working-tree state: clean (`servers/frontend/next-env.d.ts` returned to the committed version after the React 19 build).
- Last verified: `cd servers/frontend && bun run typecheck` and `bun run build` (passed) for the tab animation fix.
- Next action: report completion; no active task remaining.

### Timezone from Docker Compose (current request)
- `62455f3` — added `docker-compose.yml` (testing settings with `TZ=Asia/Colombo` for backend/frontend), minimal Dockerfiles, backend compose TZ parser (`LEADGEN_COMPOSE_FILE` / `LEADGEN_TIMEZONE` overrides), timezone-aware date/late-cutoff/epoch helpers, and `GET /api/time`; verification: `uv run mypy .` (25 files clean), TestClient `/api/time` returned `Asia/Colombo` with `+05:30` ISO timestamp, env override and custom compose file parser smoke checks passed; next action: remove Time Freeze from frontend and consume backend time/timezone.
- `deb39bc` — removed Time Freeze UI and `fakeDate` state from both ends (deleted unused duplicate `components/dashboard/dev-tab.tsx`), switched frontend clock to `/api/time` with cached server offset/timezone and server-timezone date/timestamp helpers, fixed UTC `toISOString` off-by-one date keys, stale day-rollover closure, and empty dashboard on tab switch; verification: `bun run typecheck` clean and no `fakeDate`/Time Freeze references remain; next action: unify card styling and dark-theme glass/tooltip/calendar consistency.
- `1cfd42d` — unified all cards through `ui/card.tsx` glass styling, made `.glowing-border` apply a real subtle glow, fixed dark-theme calendar day contrast and popover/tooltip glass styling, removed console logs and dead animation state in charts, made Server tab status/check-status real, removed unused duplicate `info-dialog.tsx`, and cleaned stale stack text; verification: `bun run typecheck` clean; next action: fix high-impact frontend UI bugs.
- `c1e51a6` — surfaced FastAPI `detail` errors in `fetchAPI`, filtered nullish/`'all'` query params before `URLSearchParams`, and checked HTTP status on CSV/PDF download helpers; verification: `bun run typecheck` clean; next action: fix stats card `statusFilter` null vs `'all'` mismatch.
- `580f6a0` — normalized `statusFilter` to `null` across store defaults/reset/setter and history tab so stats card selection highlights, pie sync, dropdowns, and API filters agree; verification: `bun run typecheck` clean; next action: fix attendance history chart/table/calendar interactions.
- `3b75a44` — stopped passing status to history pie/bar aggregate fetches so chart slices no longer collapse on click, wired calendar `modifiersClassNames`, added sticky header and Status column; verification: `bun run typecheck` clean; next action: fix student profile dialog window/tooltip/style leaks.
- `9f8aab9` — fixed `EditStudentForm` accidental global `window.open` dependency, saved `contact.whatsapp`, made grade/class/role selects controlled, removed leaking global `<style>` and console.debug noise, switched profile date keys/calendar bounds to server timezone; verification: `bun run typecheck` clean; next action: fix manual attendance TimeCombo hoisting and add-student form bugs.
- `4981fed` — hoisted `TimeCombo` out of `ManualAttendanceTab` render so typing keeps focus, added local draft state and strict `HH:mm` validation, and initialized calendar month from server today; verification: `bun run typecheck` clean; next action: fix month-year-selector backend URL and server-timezone bounds.
- `caf5e3a` — switched `MonthYearSelector` `has_data` checks from hardcoded `hostname:5000` to `getAttendanceHasData` via Next rewrites and used `getServerToday()` for future month bounds; verification: `bun run typecheck` clean; next action: fix add-student form and remaining tab/UI issues.
- `47dc53d` — normalized add-student phone digits in Zod, added/saved WhatsApp field, made grade/class/role selects controlled, and reset fingerprints from updated roster count; verification: `bun run typecheck` clean; next action: fix remaining tab/UI issues and run final verification.
- `a2aad4b` — enforced password validation before authorization, used server date for prefects CSV filename, and tied Server tab health display to actual `/api/health` status; verification: `bun run typecheck` clean; next action: run final backend/frontend verification and report completion.
- `6be3c27` — declared all backend paths, CORS origins, role passwords, token settings, poll timings, late cutoff, and timezone in `docker-compose.yml` using `${VAR:-default}` interpolation; verification: YAML parse returned 17 backend env keys; next action: replace `servers/backend/src/config.py` with env-only runtime settings.
- `f7bbe08` — deleted `servers/backend/src/config.py` (including compose YAML parser and `LEADGEN_COMPOSE_FILE`) and replaced it with `servers/backend/src/runtime.py` reading only the Docker-provided environment (`TZ`/`LEADGEN_TIMEZONE` + all `LEADGEN_*` vars), updating all backend imports; verification: `uv run mypy .` (25 files clean), TestClient `/api/time` default `Asia/Colombo` `+05:30` and `TZ=UTC LEADGEN_LATE_CUTOFF_HOUR=8 LEADGEN_LATE_CUTOFF_MINUTE=30` override `UTC` `08:30`; next action: report completion; no active task remaining.

### Student profile attendance line graph visual fixes (current request)
- `38eca82` — rewrote `MiniTrendChart` to derive arrival minutes from `arrival_minutes`/`arrival_local`/`checkInTime`, use rounded time-axis bounds, fix clipped axis margins and crowded day ticks, remove fake absent sentinel values from the arrival line (absent days now render as separate red markers), show full date/status/arrival in tooltips, and add a status legend; verification: `bun run typecheck` clean; next action: feed the dialog chart authoritative trend points and remove the broken monthly-history derivation.
- `2d39a34` — switched the profile dialog line graph to `attendanceTrend` from `getStudentAttendanceTrend` (which includes server-computed arrival minutes/status), added loading and empty states, and removed the dead `monthlyTrendPoints` derivation that nulled arrival minutes; verification: `bun run typecheck` and `bun run build` clean; next action: report completion (unrelated working-tree deletions/generated changes left untouched).

### UUIDv7 student ID migration (current request)
- `ac0653a` — replaced SHA-1 student ID generation with RFC 9562 UUIDv7 (monotonic within a millisecond), switched explicit ID validation to `is_uuid7`, and added `migrate_legacy_student_ids()` called from `init_db()` to rewrite SHA-1 IDs across students, fingerprints, backup items, and attendance records; verification: `uv run mypy .` (25 files clean) and 500 generated IDs passed version/variant/monotonic/collision checks; next action: run migration on local databases and verify row counts and ID formats.
- Local data migration — ran `init_db()` on `students.db` and `attendance.db` and rewrote the two existing backup `.db` files with the same old→new mapping; verification: 24 students, 48 fingerprint rows, 722 attendance rows, all 793 live `student_id` values UUIDv7 with zero SHA-1; TestClient smoke of `/api/students`, profile/trend/aggregate endpoints, CSV export, `/api/scan`, and isolated add-student + legacy-SHA-1 CSV import all returned UUIDv7 IDs; next action: update agent constraint docs.
- `e536eaf` — updated `AGENTS.md` and `servers/frontend/AGENTS.md` to declare RFC 9562 UUIDv7 as the canonical `student_id` (staged only the constraint line in the frontend file, preserving generated Next.js agent-rules block); verification: `git diff --cached` showed only the two constraint lines; next action: run final mypy, frontend typecheck/build, and report completion.
- `62b426e` — removed all legacy SHA-1 migration/compatibility code: deleted `SHA1_PATTERN`, `is_sha1_hex`, `migrate_legacy_student_ids`, compat parameters on `generate_student_id`, and the `init_db()` migration hook; tightened CSV/JSON student import and frontend `getStudentId` to canonical `student_id` only; verification: `uv run mypy .` (25 files clean), `bun run typecheck`, `bun run build`, grep confirmed no SHA-1/migration code in backend/frontend sources, TestClient add/import smoke returned UUIDv7 IDs; next action: report completion.
- Fresh test-data IDs (data-only, no code changes) — generated 24 brand-new UUIDv7 values and replaced every `student_id` across `students.db`, `attendance.db`, and both backup DBs with one consistent mapping; verification: 24 students, 48 fingerprints, 722 attendance rows, 720 backup attendance rows all valid UUIDv7 with zero old IDs remaining, roster names unchanged, TestClient `/api/students` and `/api/scan` passed; next action: report completion (offer to add new fictional test students if desired).

### Attendance history tab animation smoothing (current request)
- `c6f85b2` — removed the custom `useTweenedArray` requestAnimationFrame loop and dead animation state/effects in `attendance-history-tab.tsx`, and let Recharts animate the trend lines natively (`isAnimationActive`, 650ms `ease-out`); verification: `bun run typecheck` clean; next action: smooth pie active-slice transition, unify bar timing, and add smooth chart/calendar view transitions.
- `6db01aa` — replaced the abrupt Recharts `activeShape` translation with a CSS-transitioned per-slice `Cell` `transform` (smooth on both select and deselect) and unified Pie/Bar/Line timing to 650ms `ease-out` with no staggered bar starts; verification: `bun run typecheck` clean and Recharts `Cell` style propagation confirmed in `Pie.js`/`Sector.js`; next action: smooth chart view/calendar transitions and table hover.
- `634440d` — added a Framer Motion `AnimatePresence` fade/slide between the line-trend and pie+bar views, fade-in transitions for calendar/no-data states with day-color transitions, and `transition-colors` row hover; verification: `bun run typecheck` and `bun run build` clean; next action: report completion, leaving unrelated `servers/frontend/AGENTS.md` generated-block change untouched.
- `9a93675` — smoothed reverse transitions in `attendance-history-tab.tsx`: direction-aware `AnimatePresence` chart variants (toggling back reverses the slide direction), symmetric `cubic-bezier(0.4, 0, 0.2, 1)` easing for pie slice select/deselect, fixed-height crossfade for calendar/skeleton/no-data states in both directions, and `ease-in-out` row hover; verification: `bun run typecheck` and `bun run build` clean; next action: report completion (unrelated `servers/frontend/AGENTS.md` generated-block change left untouched).

### Remove old admin role and rename dev to Admin (current request)
- `ff28146` — removed `LEADGEN_DEV_PASSWORD` and old `admin` default in `runtime.py`/`docker-compose.yml`; only `admin` (default password `dev`) and `moderator` remain; updated local `students.db` password rows to match (uncommitted data); verification: `uv run mypy .` (25 files clean) and TestClient auth/password-update smoke (`admin`/`dev` works, `dev` role and `admin` password rejected, `dev` target role ignored); next action: update frontend auth roles and role-gated UI.
- `57ac8af` — set frontend `Role` to `'admin' | 'moderator'`, renamed unlock state to `isAdminUnlocked`/`unlockAdminMode`/`lockAdminMode`, simplified sign-in dropdown to Moderator/Admin (removed hidden Alt+Shift Dev item and dev badge), renamed `dev-auth-dialog.tsx` to `admin-auth-dialog.tsx` validating `'admin'`, and removed `admin-tab.tsx`/`admin-actions.tsx`; verification: completed by following commits; next action: finish wiring role-gated UI.
- `acb1446` — mapped former dev checks to the new `admin` role across `page.tsx`, `dashboard-layout.tsx`, `password-management.tsx`, `backup-management.tsx`, `add-student-form.tsx`, `student-profile-dialog.tsx`, `manage-prefects-tab.tsx`, and `README.md`; removed old admin-only tab/actions and admin/dev password split; verification: `bun run typecheck` and `bun run build` clean; next action: commit relabeled admin tools tab.
- `92ae24d` — renamed `dev-tab.tsx` to `admin-tools-tab.tsx` (`DevTab` → `AdminToolsTab`), renamed DevLocker/unlock labels and action-log tags to Admin, and switched authorization dialogs to `role="admin"`; verification: `uv run mypy .` (25 files clean), `bun run typecheck`, `bun run build`, local-DB TestClient auth smoke (`admin`/`dev` and `moderator`/`moderator` succeed, `dev` role rejected), and grep confirmed no remaining role-name `dev` references; next action: report completion (unrelated `servers/frontend/AGENTS.md` generated-block change left untouched).

### Student profile line graph animation (current request)
- `afd3032` — enabled Recharts animation (650ms `ease-out`, matching the history tab trend) on the student profile arrival line and absent-marker line in `mini-trend-chart.tsx`; verification: `bun run typecheck` and `bun run build` clean; next action: delay animation until the profile dialog finishes rendering.
- `85b6afd` — added `animationBegin={300}` to both profile trend lines so the line draws after the dialog's 200ms entrance and profile content render settle; verification: `bun run typecheck` and `bun run build` clean; next action: replace fixed delay with an explicit skeleton fade-out before chart mount.
- `7653217` — kept the skeleton `animate-pulse` intact, added a Framer Motion `AnimatePresence mode="wait"` fade-out (220ms) with a single `loading-skeleton` key before mounting the chart, and removed `animationBegin` from `MiniTrendChart` so the 650ms line draw starts only after the skeleton has faded out; verification: `bun run typecheck` and `bun run build` clean; next action: make calendar the default profile view.
- `2e043e1` — set `showTrend` initial state to `false` and reset it on dialog close so the attendance calendar renders by default on each profile open (line graph still available via the toggle); verification: `bun run typecheck` and `bun run build` clean; next action: make the profile line animation one continuous left-to-right sweep.
- `998c7ef` — replaced Recharts' per-subpath stroke-dash animation (`connectNulls={false}` split the line at absent days) with a Framer Motion 650ms `inset(0% 100% 0% 0%)` → `inset(0% 0% 0% 0%)` clip reveal keyed on plotted data, so the whole line and markers sweep left-to-right as one continuous animation after the skeleton fade-out; verification: `bun run typecheck`, `bun run build`, and `mixComplex` inset interpolation smoke (`inset(0% 50% 0% 0%)` at t=0.5) clean; next action: report completion (unrelated `servers/frontend/AGENTS.md` generated-block change left untouched).

### Dashboard status tile scale (current request)
- `67d0587` — reduced `stats-cards.tsx` growth for On Time/Late/Absent tiles from `hover:scale-105`/`scale-110` to `hover:scale-[1.02]`/`scale-[1.03]` with mutually exclusive classes so a selected tile never grows further on hover or overlaps neighbors across the `gap-4` grid; total card hover likewise reduced to `1.02`; verification: `bun run typecheck` and `bun run build` clean; next action: report completion (unrelated `servers/frontend/AGENTS.md` generated-block change left untouched).

### Tab bar animated slider (current request)
- `4fbb830` — turned the shared tab bar trigger indicator into an animated slider in `servers/frontend/src/components/ui/tabs.tsx` by tracking active tab value via Tabs context and rendering a single `motion.div` (`layoutId="active-tab-indicator"`) only for the active trigger; verification: `cd servers/frontend && bun run typecheck` clean; next action: report completion (unrelated `servers/frontend/AGENTS.md` generated-block change left untouched).

### Glass look for filter boxes and sliders (current request)
- `0ab8723` — made filter boxes glassy/translucent across shared UI primitives (`input`, `select` trigger/content, `textarea`, outline `button`, `popover`, `dropdown-menu`, `tooltip`): semi-transparent `bg-background/45` or `bg-popover/75`, `backdrop-blur`, and soft border/shadow; verification: `cd servers/frontend && bun run typecheck` clean; next action: make the tab-bar and range sliders translucent to complete the glass look.
- `786fdfb` — made the tab-bar slider (`tabs.tsx`: `bg-muted/40` track + `bg-background/55` animated indicator) and Radix range slider (`slider.tsx`: translucent track/range/thumb with backdrop blur) glassy; verification: `cd servers/frontend && bun run typecheck` and `bun run build` clean; next action: report completion (unrelated `servers/frontend/AGENTS.md` generated-block change left untouched).

### Modern translucent UI refresh (current request)
- `527f03b` — introduced a `--glass` theme token and `glass-control` utility, lightened dark-mode surface/border tokens and reduced card tint (`bg-card/45`), added layered radial ambient gradients to the page background, and made dialogs/alert dialogs/sheets/overlays, chart tooltips, table footer, switches, and checkboxes lighter and translucent; verification: `bun run typecheck` and `bun run build` clean; next action: lighten filter inputs/selects/popovers/menus and sliders/tab bar with the new glass token.
- `7b638c6` — applied `glass-control` (`border-white/15 bg-glass/20 backdrop-blur-xl`) to inputs, selects, textareas, outline buttons, and replaced dark `bg-popover/75` menus/tooltips with `bg-glass/30 backdrop-blur-2xl`; lightened slider track/thumb, tab-bar track/indicator, alerts, toasts, progress, skeletons, badges, and avatars; verification: `bun run typecheck` and `bun run build` clean; next action: remove dark component-level overrides and verify the whole UI.
- `0266498` — removed redundant `glassmorphic` overrides from all Input/Textarea/SelectTrigger filter controls so `glass-control` applies consistently, and replaced the remaining opaque `bg-black/65`, `bg-background`, and `bg-card/95` tooltips/no-data/sticky table headers in `attendance-history-tab.tsx` with translucent `bg-glass` glass panels; verification: `bun run typecheck` and `bun run build` clean; next action: polish dialogs/overlays and report completion.
- `f70e374` — switched dialog, alert dialog, sheet, menubar, checkbox, and switch surfaces to the `bg-glass` frosted-glass treatment; verification: `bun run typecheck` and `bun run build` clean; next action: report completion (unrelated `servers/frontend/AGENTS.md` generated-block change left untouched).

### Strict design system and dark-theme contrast fix (current request)
- `916b206` — added `src/design-system/tokens.ts` as the single typed source of truth for complete light and dark palettes (semantic colors, status hues, 16 surface recipes with hover/focus states, ambient gradients), `scripts/generate-design-system.ts` (`design-system` / `design-system:check` scripts), and generated `src/design-system/generated.css`; dark glass tint dialed back from washed-out gray to deep navy glass; verification: `bun run design-system:check` and `bun run typecheck` clean; next action: wire globals.css, tailwind config, and layout to the generated system.
- `86c8963` — generator now injects the theme block between markers in `src/app/globals.css` (avoids Turbopack panic on standalone `@layer` CSS files), removed ad-hoc color utilities, wired `layout.tsx` to `.ds-ambient`, and added semantic status/highlight colors to `tailwind.config.ts`; verification: `bun run design-system:check`, `bun run typecheck`, and `bun run build` clean; next action: migrate all components to `.ds-*` surface/status classes.
- `d468cfc` — migrated all 48 component files from raw palette/glass classes to strict `.ds-*` surface, status text, and `.ds-pill-*` / `.ds-day-*` classes; verification: `bun run design-system:check`, `bun run typecheck`, and `bun run build` clean, grep audit found no raw black/white/glass/status-palette backgrounds; next action: commit generator pill recipes and document the design system.
- `2e9ddb7` — added `.ds-pill-*` status badge recipes to the design-system generator (CSS block regenerated in `d468cfc`); verification: `bun run design-system:check`, `bun run typecheck`, and `bun run build` clean; next action: document the design system.
- `cff1583` — added `servers/frontend/DESIGN_SYSTEM.md` documenting strict rules, full light/dark color token table, surface recipes, and status/ambient helpers; verification: documentation only, `bun run design-system:check` and `bun run build` clean; next action: deepen light-theme contrast to avoid washed-out white.
- `7613d16` — deepened light-theme background, glass, muted/secondary/accent, border/input, and ambient gradient stops so light mode has visible depth instead of washed-out white; regenerated CSS block and updated docs table; verification: `bun run design-system:check`, `bun run typecheck`, and `bun run build` clean; next action: report completion to user (unrelated `servers/frontend/AGENTS.md` generated-block change left untouched).
- `a730e17` — lifted dark card surfaces for clearer separation from the background (`--card` to `220 26% 17%`, `.ds-card` to `card/0.74` with stronger highlight border/shadow) while keeping the frosted glass look; regenerated CSS and updated docs; verification: `bun run design-system:check`, `bun run typecheck`, and `bun run build` clean; next action: visual dark-mode smoke check if a browser is available (unrelated `servers/frontend/AGENTS.md` generated-block change left untouched).
- `606d691` — pushed the whole design system toward a more translucent “glace” look: brighter but clearer dark glass tokens, stronger card/control/menu blur and highlight edges, softer overlays, and lighter frosted light surfaces with inset highlights; regenerated `globals.css`; verification: `bun run design-system:check`, `bun run typecheck`, and `bun run build` clean; next action: refresh design-system docs and do a visual smoke check if a browser is available (unrelated `servers/frontend/AGENTS.md`/`next-env.d.ts` changes left untouched).
- `e166b13` — synced `DESIGN_SYSTEM.md` token and surface tables to the new translucent/glace values; verification: documentation only, design-system check/typecheck/build already clean; next action: visual dark/light smoke check if a browser is available (unrelated `servers/frontend/AGENTS.md`/`next-env.d.ts` changes left untouched).
- `a05fd3a` — cleaned up the color plate for a calmer, more cohesive look: reduced hue clash (single cool-blue/slate family), softened ambient glows, harmonized chart/status accents, and kept the translucent glass surfaces; regenerated `globals.css`; verification: `bun run design-system:check`, `bun run typecheck`, and `bun run build` clean; next action: sync design-system docs and visual smoke check if a browser is available (unrelated `servers/frontend/AGENTS.md` change left untouched).
- `31b8412` — synced `DESIGN_SYSTEM.md` to the cleaned palette values; verification: docs only, design-system check/typecheck/build already clean; next action: visual smoke check if a browser is available (unrelated `servers/frontend/AGENTS.md` change left untouched).

### Tab bar animation glitch fix (current request)
- `cfb1976` — scoped the tab indicator `layoutId` per Tabs instance with `useId` (prevents cross-tab-group layout-animation collisions between main/profile tabs), added `initial={false}` and a non-interactive indicator, and replaced spring overshoot with a 220ms cubic-bezier tween for a smooth slide; verification: `cd servers/frontend && bun run typecheck` and `bun run build` clean; next action: report completion (unrelated `servers/frontend/AGENTS.md` generated-block change left untouched).

### Deep slate-blue dark theme palette (current request)
- `4e4cf33` — rethemed dark design-system tokens to the requested cool slate-blue palette (base `#131b2b`, cards `#1b2538`, translucent frosted popovers/dialogs `#2a3a54` @ ~82-86% with crisp `#3b4f70` border and backdrop blur so background text does not bleed through, controls `#223047`/`#334460` with `#2c3d59` hover, dividers `#2a364c`, text `#e2e8f0`/`#8fa3bf`, disabled `#526480`, primary `#3b82f6`→`#60a5fa`, active tab `#26344b`/`#3b4d6b`, success `#34d399`) and regenerated `globals.css`; synced `DESIGN_SYSTEM.md`; verification: `bun run design-system:check`, `bun run typecheck`, and `bun run build` clean; next action: commit this PROGRESS update and report completion (unrelated `servers/frontend/AGENTS.md` change left untouched).

### Modern slick glass UI refresh (current request)
- `b785e62` — made the dark UI more translucent/glassy via `servers/frontend/src/design-system/tokens.ts` (deeper slate base, lower-alpha frosted card/control/menu/dialog surfaces, stronger backdrop blur and highlight edges, softer overlay, richer ambient blue/cyan glows) and regenerated `servers/frontend/src/app/globals.css`; verification: `bun run design-system`, `bun run design-system:check`, `bun run typecheck`, and `bun run build` clean (Next.js 16.1.6); next action: sync design-system docs.
- `491dae1` — synced `servers/frontend/DESIGN_SYSTEM.md` token/surface tables and dark-theme note to the new glassy values; verification: docs-only change, checks already clean; next action: report completion (unrelated `servers/frontend/AGENTS.md` change left untouched).

## Permanent constraints
- Backend is a from-scratch FastAPI service in `servers/backend/src` using long polling (`/api/events/poll`), separate SQLite databases (`students.db`, `attendance.db`), and RFC 9562 UUIDv7 `student_id` values.
- Do not read, reuse, port, or reference legacy backend code. Do not reintroduce WebSockets/Socket.IO or numeric student IDs.
- Frontend is Next.js under `servers/frontend/`; follow `servers/frontend/AGENTS.md`.
- Never commit secrets or SQLite databases. Stage only intended files. Preserve unrelated working-tree changes.
- Commit each step immediately with a short conventional message, then append to this file and commit the log update separately (`docs: update progress handoff`).

## Completed work chronicle
### Backend rewrite and frontend compatibility
- `2ab9859` — reset backend package/configuration to the new FastAPI layout.
- `1e6cca2` — added separate Students/Attendance SQLite schemas; cleanup commits `34d60fe`, `b91110e`.
- `6306420` — added SHA-1 `student_id` generation service.
- `3688530` — implemented REST API for students, attendance, auth/logs, backups, and exports.
- `0c03de5` — added long-poll event stream (`/api/events/poll`) and event publishing from mutations.
- `679b9fc` — fixed backend typing for mypy and added SQLite schema validation on database uploads.
- `2ca529a` — updated frontend state/actions/profiles/manual attendance to keep SHA-1 IDs as strings; added `AttendanceSummary` type.
- `df93bf6` — updated README from Flask/Socket.IO to FastAPI/long polling and two SQLite DBs.

### Workspace and tool config
- `d0700d1` — replaced `cspell.json` with `codebook.toml`.
- `ef6f954` — committed generated Next.js `next-env.d.ts` and `servers/frontend/AGENTS.md` at that time (superseded below).

### Local fake data
- Seeded 24 fictional students across grades 6–13 and all static classes, with roles, contact info, and two fingerprints each.
- Seeded 720 attendance records (on time / late / absent with realistic check-in times) and 30 `school_days` rows.
- Verified via services: 24 students, 48 fingerprint rows, 720 attendance rows, summary/trend/aggregate endpoints populated.

### Agent policy and handoff (current request)
- `dedbd13` — deleted `GEMINI.md` per user instruction, ignoring its contents.
- `6269e19` — rewrote `servers/frontend/AGENTS.md` from scratch, ignoring its generated Next.js contents; includes incremental-commit and `PROGRESS.md` workflow plus frontend contract.
- `0f05b3b` — added root `AGENTS.md` with repo-wide incremental-commit, verification, and handoff rules.
- `3273bc4` — created `PROGRESS.md` with the full handoff record; verification: `git status` checked; next action: append this entry in a separate commit and confirm the handoff state.
- Appending the `3273bc4` handoff entry (this commit: `docs: record handoff log creation`); next action: verify `git status` and `git log`, then resume the user's next request.

### Next.js / React 19 upgrade
- `34200d5` — bumped `servers/frontend/package.json` to `next@^16.5.3`, `react@^19.3.1`, `react-dom@^19.3.1`, `@types/react@^19.3.4`, `@types/react-dom@^19.3.0`; verification: registry latest checked (`next` 16.5.3, React 19.3.1; peer deps support React 19); next action: run `bun install`, typecheck, and build.
- `6dfbd60` — refreshed `servers/frontend/bun.lock` via `bun install`; verification: installed `next@16.5.3`, `react@19.3.1`, `react-dom@19.3.1`, `bun run typecheck` clean, `bun run build` passed with no React 18 deprecation warning; next action: update `servers/frontend/AGENTS.md` stack note from React 18 to React 19.
- `c9fffa2` — updated `servers/frontend/AGENTS.md` to Next.js 16.5.3 / React 19; verification: `git status` clean aside from this log; next action: run final status/typecheck check and report completion.

### Legacy file cleanup (current request)
- `a4d8184` — removed unused legacy files (`.vscode/settings.json`, `.vscode/tasks.json`, `stuff/Work_list.txt`, `stuff/comand_cheet_sheet.txt`, `stuff/nots.txt`, `unused/database/*.db`, `unused/database/passwords.json`); verification: `git diff --cached --stat` confirmed 9 deletions only, no code references to removed paths (`rg` clean outside PROGRESS.md); next action: commit this PROGRESS update separately and report (unrelated `servers/frontend/AGENTS.md` change left untouched).

### Branch cleanup (current request)
- Branch cleanup (git refs only, no commit) — deleted remote branches `next-phase` and `next-phase-2` from `origin` via `git push origin --delete next-phase next-phase-2` and pruned remote-tracking refs; local repo already had only `main`; verification: `git branch -a` shows only `main`, `origin/HEAD`, `origin/main`; next action: report completion (unrelated `servers/frontend/AGENTS.md` change left untouched).

## Verification history
- Backend: `uv run --project servers/backend/src mypy .` — `Success: no issues found in 25 source files`.
- Backend: `uv run --project servers/backend/src pytest -q` — no tests present (warning only).
- Backend integration: full TestClient smoke covering auth, student CRUD/filtering, attendance save/scan/summary/trend/aggregate, logs, CSV/JSON/PDF export and import, backups/restore/upload validation, deletion flows, events poll, and connection stats.
- Backend long polling: concurrent poll woke on published event; empty poll timed out; connection stats returned to zero.
- Frontend: `bun run typecheck` and `bun run build` in `servers/frontend` both passed.

## Useful commands
- Start all: `bun run dev` from repo root.
- Backend only: `uv run --project servers/backend/src uvicorn servers.backend.src.fastapi_app:app --host 0.0.0.0 --port 5000 --reload`.
- Backend typecheck: `cd servers/backend/src && uv run mypy .`.
- Frontend typecheck/build: `cd servers/frontend && bun run typecheck` / `bun run build`.
- Inspect DB counts: `uv run --project servers/backend/src python -c "from servers.backend.src.services import students, attendance; print(len(students.list_students()), len(attendance.all_attendance_records()))"` with `PYTHONPATH=.` from repo root.

## Logging rule
Append entries in chronological order using this shape:

```
- `HASH` — what changed; verification run; next action.
```

Commit `PROGRESS.md` separately after the step it documents. If interrupted, write the current state and next action before stopping.
### Tab bar animation glitch fix (current request)
- `951123c` — smoothed the shared tab indicator in `servers/frontend/src/components/ui/tabs.tsx` by replacing per-trigger `layoutId` indicator mounts with a single measured indicator inside `TabsList` (ResizeObserver + frame-synced x/y/width/height animation, initial no-jump frame); verification: `cd servers/frontend && bun run typecheck` clean; next action: report completion (unrelated working-tree changes left untouched).

### Translucent popup glass (current request)
- `6424c43` — made app popups more translucent/frosted in the design-system source of truth (`servers/frontend/src/design-system/tokens.ts`: lower-alpha light/dark `menu`+`dialog` surfaces, stronger blur, softer overlay) and regenerated `servers/frontend/src/app/globals.css`; this covers all dialog/alert-dialog/sheet/popover/dropdown/tooltip surfaces via shared `ds-dialog`/`ds-menu`/`ds-overlay` classes; verification: `cd servers/frontend && bun run design-system && bun run typecheck` clean; next action: commit this PROGRESS update and report completion (unrelated `servers/frontend/AGENTS.md` change left untouched).
