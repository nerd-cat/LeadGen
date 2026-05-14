"""
Global application state and authentication helpers for FastAPI.
This module replaces the state management previously in app.py.
"""
import os
import json
import uuid
import threading
import asyncio
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Optional, Set, Any
from .config import ATTENDANCE_ONTIME_END, ATTENDANCE_LATE_END

# Password file path
PASSWORDS_JSON_PATH = Path(__file__).resolve().parents[1] / 'database' / 'passwords.json'

# Store authenticated sessions (token -> role)
http_sessions: Dict[str, str] = {}
authenticated_sessions = http_sessions

# Track all connected session IDs (for metrics)
connected_sids: Set[str] = set()

# Long-poll event queue
_events: List[dict] = []
_event_id = 0
_events_cv = threading.Condition()
_max_events_store = 2000

# Optional scanner token for unauthenticated scanner devices
SCANNER_TOKEN = os.environ.get('SCANNER_TOKEN', 'dev-scanner-token')

def get_passwords() -> Dict[str, str]:
    """Read passwords from JSON file."""
    if PASSWORDS_JSON_PATH.exists():
        with open(PASSWORDS_JSON_PATH, 'r') as f:
            try:
                return json.load(f)
            except Exception:
                pass
    
    # Default passwords if file doesn't exist or is invalid
    default_passwords = {
        "admin": "admin",
        "moderator": "moderator",
        "dev": "dev"
    }
    # Create the file with defaults
    PASSWORDS_JSON_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(PASSWORDS_JSON_PATH, 'w') as f:
        json.dump(default_passwords, f, indent=2)
    return default_passwords

def save_passwords(passwords: Dict[str, str]):
    """Save passwords to JSON file."""
    PASSWORDS_JSON_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(PASSWORDS_JSON_PATH, 'w') as f:
        json.dump(passwords, f, indent=2)

def get_password(role: str) -> Optional[str]:
    """Get password for a specific role."""
    passwords = get_passwords()
    return passwords.get(role)

def validate_password(role: str, password: str) -> bool:
    """Validate a password for a role."""
    stored_password = get_password(role)
    return stored_password is not None and stored_password == password

def create_http_session(role: str) -> str:
    """Create a simple server-side HTTP session token for `role`."""
    token = uuid.uuid4().hex
    http_sessions[token] = role
    return token

def validate_http_token(token: str) -> Optional[str]:
    """Validate an HTTP session token and return the associated role, or None."""
    if not token:
        return None
    return http_sessions.get(token)

def invalidate_http_session(token: str):
    """Remove an HTTP session token."""
    http_sessions.pop(token, None)

def append_event(event_type: str, data: Optional[dict] = None) -> dict:
    """Append an event to the in-memory queue and notify waiters."""
    global _event_id, _events
    with _events_cv:
        _event_id += 1
        ev = {
            'id': _event_id,
            'ts': datetime.utcnow().isoformat() + 'Z',
            'type': event_type,
            'data': data or {}
        }
        _events.append(ev)
        # Keep store bounded
        if len(_events) > _max_events_store:
            _events = _events[-_max_events_store:]
        _events_cv.notify_all()
        return ev

def broadcast_data_change(event_type: str, data: Optional[dict] = None):
    """Broadcast a data change event."""
    append_event(event_type, data)

def get_events_since(since_id: int) -> List[dict]:
    """Get all events with ID greater than since_id."""
    with _events_cv:
        if since_id < 0:
            since_id = 0
        return [e for e in _events if e['id'] > since_id]

def wait_for_events(since_id: int, timeout_sec: int = 25) -> List[dict]:
    """Block until events newer than `since_id` are available or timeout."""
    end_ts = datetime.utcnow().timestamp() + float(timeout_sec)
    with _events_cv:
        out = [e for e in _events if e['id'] > since_id]
        while not out and datetime.utcnow().timestamp() < end_ts:
            remaining = end_ts - datetime.utcnow().timestamp()
            if remaining <= 0:
                break
            _events_cv.wait(timeout=remaining)
            out = [e for e in _events if e['id'] > since_id]
        return out
