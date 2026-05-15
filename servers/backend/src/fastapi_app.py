from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.responses import JSONResponse, StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional, List
import traceback
import sqlite3
import time
from datetime import datetime, date, timedelta, timezone
import asyncio
import json
import csv
import io
import shutil
from pathlib import Path
from reportlab.lib.pagesizes import A4, landscape
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.platypus.flowables import Flowable
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib import colors

# Import migrated modules
from .database import get_db_connection, DatabaseContext, create_db_file_backup, recalculate_school_days
from . import state
from . import logic
from . import worker

app = FastAPI(title="LeadGen Backend (FastAPI)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event('startup')
async def startup_event():
    import asyncio
    worker.setup_worker(asyncio.get_event_loop())

@app.get("/api/health")
async def health():
    return {"status": "ok"}

@app.get('/api/server/connections')
async def api_server_connections():
    try:
        total = len(state.connected_sids)
        authenticated = len(state.http_sessions)
        return JSONResponse({'success': True, 'total': total, 'authenticated': authenticated})
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get('/api/events/poll')
async def api_events_poll(since: Optional[int] = Query(0), timeout: Optional[int] = Query(25)):
    import asyncio
    try:
        loop = asyncio.get_running_loop()
        events = await loop.run_in_executor(None, state.wait_for_events, int(since or 0), int(timeout or 25))
        latest = max((e['id'] for e in events), default=int(since or 0))
        return JSONResponse({'success': True, 'events': events, 'latest_id': latest})
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get('/api/static-filters')
async def api_static_filters():
    try:
        out = logic.compute_static_filters_from_db()
        return JSONResponse({'success': True, **out})
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post('/api/save-attendance')
async def api_save_attendance(request: Request):
    try:
        payload = await request.json()
        students_to_save = payload.get('students')
        if not students_to_save:
            return JSONResponse({'success': False, 'message': 'No student data provided'}, status_code=400)
        
        conn = get_db_connection('attendance')
        cur = conn.cursor()
        affected_ids = []
        now_iso = datetime.utcnow().isoformat()
        for s in students_to_save:
            sid = s.get('student_id')
            d = s.get('date')
            status = s.get('status')
            if sid and d and status:
                cur.execute('INSERT OR REPLACE INTO attendance_records (student_id, date, status, updated_at) VALUES (?, ?, ?, ?)', (sid, d, status, now_iso))
                affected_ids.append(sid)
        conn.commit()
        conn.close()
        
        recalculate_school_days()
        worker.broadcast_data_change('attendance_updated', {'affectedIds': affected_ids})
        worker.request_recalc(affected_ids)
        return JSONResponse({'success': True})
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post('/api/scan')
async def api_scan(request: Request):
    try:
        data = await request.json()
        result = await asyncio.to_thread(logic.perform_scan_sync, data.get('fingerprint'), data.get('scanner_token'))
        return JSONResponse(result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post('/api/auth/login')
async def api_auth_login(request: Request):
    try:
        data = await request.json()
        if state.validate_password(data.get('role'), data.get('password')):
            token = state.create_http_session(data.get('role'))
            return JSONResponse({'success': True, 'token': token, 'role': data.get('role')})
        return JSONResponse({'success': False, 'message': 'Invalid credentials'}, status_code=401)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post('/api/auth/validate')
async def api_auth_validate(request: Request):
    try:
        data = await request.json()
        if data.get('token'):
            role = state.validate_http_token(data.get('token'))
            return JSONResponse({'success': True, 'valid': bool(role), 'role': role})
        if data.get('role') and data.get('password'):
            valid = state.validate_password(data.get('role'), data.get('password'))
            return JSONResponse({'success': True, 'valid': bool(valid)})
        return JSONResponse({'success': False}, status_code=400)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/students")
async def api_get_students(date: Optional[str] = Query(None)):
    try:
        students = logic.get_all_students_with_history(date)
        return JSONResponse({"success": True, "students": students})
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/students/{student_id}")
async def api_get_student(student_id: int):
    try:
        student = logic.get_student_by_id(student_id)
        if not student:
            raise HTTPException(status_code=404, detail="Student not found")
        return JSONResponse({"success": True, "student": student})
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get('/api/students/{student_id}/summary')
async def api_get_student_summary(student_id: int):
    try:
        student = logic.get_student_by_id(student_id)
        if not student:
            raise HTTPException(status_code=404, detail="Student not found")
        summary = logic.get_attendance_summary(student)
        return JSONResponse({'success': True, 'studentId': student_id, 'summary': summary})
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
