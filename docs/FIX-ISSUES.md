# Troubleshooting & Fixes

## Automated Fixes
- `bash tools/shell_scripts/fix-setup.sh` (repairs common dependency issues)

## Manual Fixes
- **Backend:** `cd servers/backend && pip3 install -r requirements.txt`
- **Database:** 
  - `python3 servers/backend/check_integrity.py`
  - `python3 servers/backend/cleanup_databases.py`
