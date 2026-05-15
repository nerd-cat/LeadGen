"""
Background worker for processing heavy tasks like recalculating school days
and broadcasting updates via the long-poll event queue.
"""
import queue
import threading
import asyncio
from typing import Optional, List
from .database import recalculate_school_days, start_attendance_watcher, register_post_mtime_change_callback
from .state import append_event

# Thread-based work queue
_work_queue: "queue.Queue[Optional[dict]]" = queue.Queue()
_worker_thread: Optional[threading.Thread] = None
_main_event_loop: Optional[asyncio.AbstractEventLoop] = None

def _worker_loop() -> None:
    """Worker thread: consume work items and process them."""
    from .logic import get_all_students_with_history, get_attendance_summary
    while True:
        try:
            task = _work_queue.get()
        except Exception:
            break
        
        try:
            if task is None:
                break
            
            action = task.get('action')
            if action == 'recalculate_and_broadcast':
                affected = task.get('affected_ids')
                try:
                    recalculate_school_days()
                except Exception:
                    pass

                try:
                    summaries = []
                    students = get_all_students_with_history()
                    if affected is None:
                        for student in students:
                            summary = get_attendance_summary(student)
                            summaries.append({
                                'studentId': student['student_id'],
                                'name': student['name'],
                                'grade': student['grade'],
                                'className': student['className'],
                                'summary': summary
                            })
                    else:
                        id_map = {s['student_id']: s for s in students}
                        for sid in affected:
                            srec = id_map.get(sid)
                            if not srec:
                                continue
                            summary = get_attendance_summary(srec)
                            summaries.append({
                                'studentId': srec['student_id'],
                                'name': srec['name'],
                                'grade': srec['grade'],
                                'className': srec['className'],
                                'summary': summary
                            })
                except Exception:
                    summaries = []

                # Append events for long-polling clients
                append_event('data_changed', {'type': 'attendance_db_changed', 'data': {}})
                append_event('summary_update', {'summaries': summaries})

            elif action == 'emit_data_changed':
                payload = task.get('payload', {'type': 'custom', 'data': {}})
                append_event('data_changed', payload)

        finally:
            try:
                _work_queue.task_done()
            except Exception:
                pass

def _db_watcher_callback() -> None:
    """Callback triggered when attendance DB modification time changes."""
    try:
        _work_queue.put({'action': 'recalculate_and_broadcast', 'affected_ids': None})
    except Exception:
        pass

def setup_worker(loop: Optional[asyncio.AbstractEventLoop] = None):
    """Initialize the background worker and DB watcher."""
    global _main_event_loop, _worker_thread
    if loop:
        _main_event_loop = loop
    
    if _worker_thread is None or not _worker_thread.is_alive():
        _worker_thread = threading.Thread(target=_worker_loop, name='summary-worker', daemon=True)
        _worker_thread.start()

    register_post_mtime_change_callback(_db_watcher_callback)
    start_attendance_watcher()

def request_recalc(affected_ids: Optional[List[int]] = None):
    """Request a recalculation and broadcast."""
    _work_queue.put({'action': 'recalculate_and_broadcast', 'affected_ids': affected_ids})

def broadcast_data_change(event_type: str, data: Optional[dict] = None):
    """Broadcast a data change event."""
    payload = {'type': event_type, 'data': data or {}}
    _work_queue.put({'action': 'emit_data_changed', 'payload': payload})
