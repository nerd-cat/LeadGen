from __future__ import annotations

import threading
import uuid
from collections import deque
from collections.abc import Callable
from typing import Any


class EventBus:
    def __init__(self, max_events: int = 2000) -> None:
        self._lock = threading.Lock()
        self._events: deque[dict[str, object]] = deque(maxlen=max_events)
        self._next_id = 1
        self._connections: dict[str, bool] = {}

    def publish(self, event_type: str, data: dict[str, Any] | None = None) -> dict[str, object]:
        with self._lock:
            event: dict[str, object] = {
                "id": self._next_id,
                "type": event_type,
                "data": data if data is not None else {},
            }
            self._next_id += 1
            self._events.append(event)
            return event

    def get_since(self, since: int) -> list[dict[str, object]]:
        with self._lock:
            return [dict(event) for event in self._events if int(event["id"]) > since]

    def register_connection(self, authenticated: bool) -> str:
        connection_id = uuid.uuid4().hex
        with self._lock:
            self._connections[connection_id] = authenticated
        return connection_id

    def unregister_connection(self, connection_id: str) -> None:
        with self._lock:
            self._connections.pop(connection_id, None)

    def connection_stats(self) -> tuple[int, int]:
        with self._lock:
            total = len(self._connections)
            authenticated = sum(1 for value in self._connections.values() if value)
            return total, authenticated


event_bus = EventBus()


def publish_event(event_type: str, data: dict[str, Any] | None = None) -> dict[str, object]:
    return event_bus.publish(event_type, data)


def events_since(since: int) -> list[dict[str, object]]:
    return event_bus.get_since(since)


def register_connection(authenticated: bool) -> str:
    return event_bus.register_connection(authenticated)


def unregister_connection(connection_id: str) -> None:
    event_bus.unregister_connection(connection_id)


def connection_stats() -> tuple[int, int]:
    return event_bus.connection_stats()
