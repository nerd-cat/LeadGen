# Troubleshooting & Fixes

## Manual Fixes
- **Backend:** `cd servers/backend/src && uv sync --extra dev`
- **Database:**
  - `cd servers/backend/src && uv run python check_integrity.py`
  - `cd servers/backend/src && uv run python cleanup_databases.py`

## Automated Fixes
### fixes common dependency issues

```bash
#!/usr/bin/env bash
# Hard dependency reset + reinstall for LeadGen

set -e

echo "=========================================="
echo "Hard Reset: Project Dependencies"
echo "=========================================="

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_ROOT"

echo "Project root: $PROJECT_ROOT"
echo ""
echo "Removing frontend artifacts: node_modules, .next, bun.lock, bun.lockb"
echo ""
# Confirmation prompt
echo "WARNING: This will permanently remove frontend node_modules, servers/frontend/.next,
# servers/frontend/bun.lock, servers/frontend/bun.lockb, and will delete __pycache__/.venv/uv.lock under servers/backend."
read -p "Type 'y' to proceed with hard reset (anything else aborts): " confirm
if [ "$confirm" != "y" ] && [ "$confirm" != "Y" ]; then
    echo "Aborting hard reset. No changes made."
    exit 0
fi

echo "Proceeding with hard reset..."

echo ""
echo "Removing frontend artifacts: node_modules, .next, bun.lock, bun.lockb"
rm -rf servers/frontend/node_modules
rm -rf servers/frontend/.next
rm -f servers/frontend/bun.lock
rm -f servers/frontend/bun.lockb
echo "Done removing frontend artifacts"

echo ""
echo "Removing backend generated artifacts"
if [ -d "servers/backend" ]; then
    find servers/backend -type d -name '__pycache__' -prune -exec rm -rf {} + || true
    rm -rf servers/backend/src/.venv
    rm -f servers/backend/src/uv.lock
    echo "Done removing backend artifacts"
else
    echo "servers/backend not found; skipping backend cleanup"
fi

echo ""
echo "Running project-wide install: bun run install-servers"
if command -v bun >/dev/null 2>&1; then
  bun run install-servers
else
  echo "bun not found; cannot run 'bun run install-servers'"
fi

echo ""
echo "=========================================="
echo "✅ Hard reset complete"
echo "=========================================="
echo "You can now run: bun run dev"
```
