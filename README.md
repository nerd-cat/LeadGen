# LeadGen

⚠️ **PROJECT STATUS: TEMPORARILY STOPPED**

This project is currently not in working condition and is temporarily stopped due to O/L exams. Development will resume after the exams conclude. Thank you for your understanding.

Overview
LeadGen is an attendance monitoring system intended for school environments. It combines a Next.js-based user interface with a FastAPI backend to provide real-time attendance capture, administrative controls for prefects and staff, and local data persistence via SQLite. The project is suitable for single-host or LAN deployments where simplicity and reliability are priorities.

### Core technologies

- Frontend: Next.js (React) with TypeScript
- Styling: Tailwind CSS; optional Radix UI components
- State management: Zustand
- Real-time: HTTP long polling (`GET /api/events/poll`)
- Backend: FastAPI (served with Uvicorn)
- Storage: SQLite databases stored in `servers/backend/database/`

### Primary capabilities

- Real-time attendance marking with live dashboard synchronization
- Student records management, search, and role assignments (e.g., prefect)
- Integration points for fingerprint scanners for rapid check-ins
- Historical records, CSV import/export, and automated local backups
- Role-based access control (Admin, Moderator, Developer)
- Lightweight migration tools and data integrity checks

### Architecture

- Frontend runs on port 9002 and communicates with the backend API and long-poll endpoint.
- Backend serves REST endpoints and long-poll events on port 5000 and stores data in local SQLite files: `students.db` and `attendance.db` (action and authentication logs are stored in `students.db`).

## Quick start

Make sure you have

- Bun v1.1+
- Python v3.8+
- uv

Then install the dependencies for both servers and start them by running these commands

```bash
bun run install-all
bun run dev
```

---

### Defaults

- Frontend: <http://localhost:9002> or http://host_ip:9002
- Backend API and long-poll endpoint: <http://localhost:5000> or http://host_ip:5000
- Replace <host> with your machine's IP/hostname when accessing from other devices on the network
- To point the frontend to another backend, set `NEXT_PUBLIC_BACKEND_URL`

### Repository layout

- `servers/backend/` — FastAPI application, API endpoints, utilities and helper scripts
- `servers/backend/data/` — SQLite files (keep backups before changes)
- `servers/frontend/` — Next.js application, components, and client code
- `docs/` — design notes and operational guidance

### Operational notes

- Back up `servers/backend/data/*.db` regularly before migrations or destructive operations
- Use `bash fix-setup.sh` for common dependency fixes
- Check `servers/backend/backend.log` for runtime errors and diagnostic information
- For additional implementation details, consult the source under `servers/backend/` and `servers/frontend/` or review the documents in `docs/`

### Security and production guidance

- LeadGen is intended for trusted networks. For production, deploy behind a TLS-terminating reverse proxy (for example, nginx), enforce strict CORS rules, rotate default credentials, and restrict access to the database files

### Contributing and license

- Contributions: fork the repository, create a feature branch, add tests where appropriate, and open a pull request
- License: PolyForm Noncommercial License 1.0.0. See the [`LICENSE`](LICENSE) file for details
