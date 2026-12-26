# Quick Start Guide

Run commands from the project root.

## Requirements

- Bun v1.1+
- Python v3.8+
- uv

## Setup

### (1) manual setup

```bash
bun run install-servers
```

### (2) for automated setup

 ```bash
#!/usr/bin/env bash
# Simplified setup: validate Bun and uv, then install dependencies

set -e

echo "=========================================="
echo "LeadGen Simple Setup"
echo "=========================================="

# Project root (where this script lives)
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_ROOT"

# Validate Bun
if ! command -v bun >/dev/null 2>&1; then
    echo "❌ Bun is not installed. Please install Bun v1.1 or higher."
    exit 1
fi
echo "✅ Bun $(bun --version) found"

# Validate uv
if ! command -v uv >/dev/null 2>&1; then
    echo "❌ uv is not installed. Please install uv."
    exit 1
fi
echo "✅ uv $(uv --version) found"

# Validate Python3 (>= 3.8) for uv-managed backend
if ! command -v python3 >/dev/null 2>&1; then
    echo "❌ Python 3 is not installed. Please install Python 3.8 or higher."
    exit 1
fi
py_version=$(python3 -V 2>&1 | awk '{print $2}')
py_major=$(echo "$py_version" | cut -d. -f1)
py_minor=$(echo "$py_version" | cut -d. -f2)
if [ "$py_major" -lt 3 ] || { [ "$py_major" -eq 3 ] && [ "$py_minor" -lt 8 ]; }; then
    echo "❌ Python $py_version detected. Please use Python 3.8 or higher."
    exit 1
fi
echo "✅ Python $py_version found"

echo ""
echo "Running bun run install-all from project root..."
bun run install-all

echo ""
echo "=========================================="
echo "✅ Setup Complete!"
echo "=========================================="
 ```

## Running
- `bun run dev` (starts both)
- Frontend: `http://localhost:9002`
- Backend: `http://localhost:5000`


## Development

Then install all server dependencies and debug-tools then run both servers by running these commands

```bash
bun run install-all
bun run dev
```
### Starting servers separately

Installing dependencies

```bash
bun run install-servers
```

Backend Server

```bash
bun run backend
```

Frontend Server

```bash
bun run frontend
```
