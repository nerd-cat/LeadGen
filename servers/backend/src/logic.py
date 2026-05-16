"""
Business logic for student data and attendance processing.
This module contains shared logic moved from app.py.
"""
from typing import Dict, List, Optional, Any
from datetime import date, datetime, timezone
import sqlite3
from .database import get_db_connection, get_school_days, get_student_attendance_summary, save_checkin_utc
from .config import ATTENDANCE_ONTIME_END, ATTENDANCE_LATE_END
from .utils import compute_attendance_status
from .state import SCANNER_TOKEN, authenticated_sessions, append_event, broadcast_data_change

def get_student_by_id(student_id: int) -> Optional[Dict]:
    """Get a single student with attendance history."""
    conn_students = get_db_connection('students')
    cursor_students = conn_students.cursor()
    
    # Get core student record
    cursor_students.execute('SELECT * FROM students WHERE id = ?', (student_id,))
    row = cursor_students.fetchone()
    if not row:
        conn_students.close()
        return None
    
    student = dict(row)
    
    # Get fingerprints from normalized table
    cursor_students.execute('''
        SELECT fingerprint, position FROM student_fingerprints_id
        WHERE student_id = ?
        ORDER BY position
    ''', (student_id,))
    fp_rows = cursor_students.fetchall()
    fingerprints = [''] * 4
    for fp in fp_rows:
        pos = fp['position']
        if 1 <= pos <= 4:
            fingerprints[pos - 1] = fp['fingerprint']
    
    # Get attendance history from attendance database
    conn_attendance = get_db_connection('attendance')
    cursor_attendance = conn_attendance.cursor()
    
    # Detect whether the attendance_records table has a check_in_time column.
    cursor_attendance.execute("PRAGMA table_info(attendance_records)")
    cols = [r['name'] for r in cursor_attendance.fetchall()]
    if 'check_in_time' in cols:
        cursor_attendance.execute('''
            SELECT date, status, check_in_time FROM attendance_records
            WHERE student_id = ?
            ORDER BY date DESC
        ''', (student_id,))
    else:
        cursor_attendance.execute('''
            SELECT date, status, NULL as check_in_time FROM attendance_records
            WHERE student_id = ?
            ORDER BY date DESC
        ''', (student_id,))

    rows = cursor_attendance.fetchall()
    # Build a map of existing attendance records by date for this student
    att_map = {r['date']: {'date': r['date'], 'status': r['status'], 'checkInTime': r['check_in_time']} for r in rows}
    conn_attendance.close()

    # Build attendanceHistory aligned to authoritative school_days
    school_days = get_school_days()

    history = []
    for sd in school_days:
        rec = att_map.get(sd)
        if rec:
            history.append({'date': sd, 'status': rec.get('status'), 'checkInTime': rec.get('checkInTime')})
        else:
            history.append({'date': sd, 'status': 'absent', 'checkInTime': None})

    # Get today's status
    today = date.today().isoformat()
    today_record = next((h for h in history if h['date'] == today), None)
    
    student['fingerprints'] = fingerprints
    student['contact'] = {
        'email': student.get('email'),
        'phone': student.get('phone'),
        'whatsapp': student.get('whatsapp_no') or ''
    }
    student['attendanceHistory'] = history
    student['status'] = today_record['status'] if today_record else 'absent'
    student['hasScannedToday'] = today_record is not None and today_record['status'] != 'absent'
    
    # Remove SQLite-specific fields
    for key in ['fingerprint1', 'fingerprint2', 'fingerprint3', 'fingerprint4', 'email', 'phone', 'whatsapp_no']:
        student.pop(key, None)
    
    conn_students.close()
    return student

def perform_scan_sync(fingerprint: str, scanner_token: Optional[str] = None, sid: Optional[str] = None) -> dict:
    """Synchronous scan helper reused by HTTP and WebSocket handlers."""
    try:
        unauthenticated = True
        try:
            if sid in authenticated_sessions:
                unauthenticated = False
        except Exception:
            unauthenticated = True

        if unauthenticated:
            if SCANNER_TOKEN:
                if scanner_token != SCANNER_TOKEN:
                    return {'success': False, 'message': 'Invalid scanner token'}
            else:
                return {'success': False, 'message': 'Not authenticated'}

        today_dt = date.today()
        if today_dt.weekday() >= 5:
            return {'success': False, 'message': 'Scanning not allowed on weekends'}

        if not fingerprint:
            return {'success': False, 'message': 'Missing fingerprint'}

        # Find student by fingerprint
        conn_students = get_db_connection('students')
        cursor_students = conn_students.cursor()
        cursor_students.execute('''
            SELECT s.*
            FROM students s
            JOIN student_fingerprints_id f ON s.id = f.student_id
            WHERE f.fingerprint = ?
            LIMIT 1
        ''', (fingerprint,))
        row = cursor_students.fetchone()
        if not row:
            try:
                conn_students.close()
            except Exception:
                pass
            return {'success': False, 'message': 'Student not found'}

        student = dict(row)
        student_id = student['id']
        try:
            conn_students.close()
        except Exception:
            pass

        receipt_local = datetime.now()
        receipt_utc_iso = datetime.now(timezone.utc).isoformat()
        date_str = receipt_local.date().isoformat()

        try:
            earliest_utc = save_checkin_utc(student_id, date_str, receipt_utc_iso)
        except Exception:
            conn_attendance = get_db_connection('attendance')
            cur = conn_attendance.cursor()
            try:
                cur.execute('''
                    INSERT OR REPLACE INTO attendance_records (student_id, date, status, updated_at, check_in_time)
                    VALUES (?, ?, ?, ?, ?)
                ''', (student_id, date_str, 'absent', datetime.utcnow().isoformat(), receipt_utc_iso))
                conn_attendance.commit()
                earliest_utc = receipt_utc_iso
            except Exception:
                earliest_utc = receipt_utc_iso
            finally:
                try:
                    conn_attendance.close()
                except Exception:
                    pass

        status = compute_attendance_status(receipt_local, ATTENDANCE_ONTIME_END, ATTENDANCE_LATE_END)

        conn_attendance = get_db_connection('attendance')
        cur = conn_attendance.cursor()
        try:
            cur.execute('SELECT 1 FROM attendance_records WHERE student_id = ? AND date = ?', (student_id, date_str))
            existing_row = cur.fetchone()
            if existing_row:
                cur.execute('''
                    UPDATE attendance_records
                    SET status = ?, updated_at = ?, check_in_time = ?
                    WHERE student_id = ? AND date = ?
                ''', (status, datetime.utcnow().isoformat(), earliest_utc, student_id, date_str))
            else:
                cur.execute('''
                    INSERT INTO attendance_records (student_id, date, status, created_at, updated_at, check_in_time)
                    VALUES (?, ?, ?, ?, ?, ?)
                ''', (student_id, date_str, status, datetime.utcnow().isoformat(), datetime.utcnow().isoformat(), earliest_utc))
            conn_attendance.commit()
            try:
                if status in ('on time', 'late'):
                    cur.execute('INSERT OR IGNORE INTO school_days (date, created_at) VALUES (?, ?)', (date_str, datetime.utcnow().isoformat()))
                    conn_attendance.commit()
            except Exception:
                pass
        except Exception as e:
            try:
                conn_attendance.rollback()
            except Exception:
                pass
        finally:
            try:
                conn_attendance.close()
            except Exception:
                pass

        student_data = get_student_by_id(student_id)
        # Append scan event for polling clients
        append_event('scan', {'studentId': student_id})
        # Broadcast data change for summaries
        broadcast_data_change('scan', {'studentId': student_id})

        return {'success': True, 'student': student_data}
    except Exception as e:
        return {'success': False, 'message': str(e)}

def get_all_students_with_history(target_date: Optional[str] = None) -> List[Dict]:
    """Get all students with their attendance history for a specific date (defaults to today)."""
    if target_date:
        try:
            td = date.fromisoformat(target_date)
        except Exception:
            td = date.today()
    else:
        td = date.today()

    target_date_str = td.isoformat()
    is_weekend = td.weekday() >= 5
    
    conn_students = get_db_connection('students')
    cursor_students = conn_students.cursor()
    
    cursor_students.execute('SELECT * FROM students ORDER BY name')
    students_data = cursor_students.fetchall()
    
    # Get all attendance records
    conn_attendance = get_db_connection('attendance')
    cursor_attendance = conn_attendance.cursor()
    cursor_attendance.execute("PRAGMA table_info(attendance_records)")
    cols = [r['name'] for r in cursor_attendance.fetchall()]
    if 'check_in_time' in cols:
        cursor_attendance.execute('''
            SELECT student_id, date, status, check_in_time FROM attendance_records
            ORDER BY student_id, date DESC
        ''')
    else:
        cursor_attendance.execute('''
            SELECT student_id, date, status, NULL as check_in_time FROM attendance_records
            ORDER BY student_id, date DESC
        ''')
    attendance_records = cursor_attendance.fetchall()
    conn_attendance.close()
    
    # Group attendance by student_id
    attendance_by_student: Dict[int, Dict[str, Any]] = {}
    for record in attendance_records:
        sid = record['student_id']
        if sid not in attendance_by_student:
            attendance_by_student[sid] = {}
        attendance_by_student[sid][record['date']] = {
            'date': record['date'],
            'status': record['status'],
            'checkInTime': record['check_in_time']
        }
    
    # Preload fingerprints
    cursor_students.execute('SELECT student_id, fingerprint, position FROM student_fingerprints_id')
    fp_rows = cursor_students.fetchall()
    fingerprints_by_student: Dict[int, List[str]] = {}
    for fp in fp_rows:
        sid = fp['student_id']
        pos = fp['position']
        if sid not in fingerprints_by_student:
            fingerprints_by_student[sid] = [''] * 4
        if 1 <= pos <= 4:
            fingerprints_by_student[sid][pos - 1] = fp['fingerprint']
    
    school_days = get_school_days()
    students: List[Dict] = []
    
    for row in students_data:
        student = dict(row)
        # Map 'id' to 'student_id' if missing for legacy compatibility
        if 'student_id' not in student and 'id' in student:
            student['student_id'] = student['id']
        
        sid_val = student.get('student_id')
        try:
            sid = int(sid_val) if sid_val is not None else None
        except Exception:
            continue
        if sid is None:
            continue
        
        student_att_map = attendance_by_student.get(sid, {})
        history = []
        for sd in school_days:
            rec = student_att_map.get(sd)
            if rec:
                history.append({'date': sd, 'status': rec.get('status'), 'checkInTime': rec.get('checkInTime')})
            else:
                history.append({'date': sd, 'status': 'absent', 'checkInTime': None})

        date_record = next((h for h in history if h['date'] == target_date_str), None)
        
        student['fingerprints'] = fingerprints_by_student.get(sid, [''] * 4)
        student['contact'] = {
            'email': student.get('email'),
            'phone': student.get('phone'),
            'whatsapp': student.get('whatsapp_no') or ''
        }
        student['attendanceHistory'] = history
        if is_weekend:
            student['status'] = 'weekend'
            student['lastScanTime'] = None
        else:
            student['status'] = date_record['status'] if date_record else 'absent'
            student['lastScanTime'] = date_record['checkInTime'] if date_record else None
        student['hasScannedToday'] = date_record is not None and date_record['status'] != 'absent'
        
        for key in ['fingerprint1', 'fingerprint2', 'fingerprint3', 'fingerprint4', 'email', 'phone', 'whatsapp_no', 'created_at', 'updated_at']:
            student.pop(key, None)
        
        students.append(student)
    
    try:
        students.sort(key=lambda s: (s.get('name') or '').strip().lower())
    except Exception:
        pass

    conn_students.close()
    return students

def get_attendance_summary(student: Dict, all_students: Optional[List[Dict]] = None) -> Dict:
    """Calculate attendance summary for a student."""
    try:
        sid_val = student.get('student_id')
        if isinstance(sid_val, (int, str)):
            sid = int(sid_val)
        else:
            sid = 0
        
        db_summary = get_student_attendance_summary(sid)
        total = int(db_summary.get('total_school_days', 0))
        present = int(db_summary.get('present_days', 0))
        ontime = int(db_summary.get('on_time', 0))
        late = int(db_summary.get('late', 0))

        absent = max(0, total - present)
        presence_percentage = round((present / total) * 100, 1) if total > 0 else 0.0
        absence_percentage = round((absent / total) * 100, 1) if total > 0 else 0.0
        on_time_percentage = round((ontime / total) * 100, 1) if total > 0 else 0.0
        late_percentage = round((late / total) * 100, 1) if total > 0 else 0.0

        return {
            'totalSchoolDays': total,
            'presentDays': present,
            'absentDays': absent,
            'onTimeDays': ontime,
            'lateDays': late,
            'presencePercentage': presence_percentage,
            'absencePercentage': absence_percentage,
            'onTimePercentage': on_time_percentage,
            'latePercentage': late_percentage
        }
    except Exception:
        return {
            'totalSchoolDays': 0,
            'presentDays': 0,
            'absentDays': 0,
            'onTimeDays': 0,
            'lateDays': 0,
            'presencePercentage': 0.0,
            'absencePercentage': 0.0,
            'onTimePercentage': 0.0,
            'latePercentage': 0.0
        }

def compute_static_filters_from_db() -> Dict[str, List[str]]:
    """Compute distinct grades, classes, and roles from the students DB."""
    conn = get_db_connection('students')
    cur = conn.cursor()
    try:
        cur.execute('SELECT DISTINCT grade FROM students WHERE grade IS NOT NULL ORDER BY grade')
        grades = [str(r['grade']) for r in cur.fetchall() if r['grade'] is not None]

        cur.execute("SELECT DISTINCT className FROM students WHERE className IS NOT NULL AND className != '' ORDER BY className")
        classes = [r['className'] for r in cur.fetchall()]

        cur.execute("SELECT DISTINCT role FROM students WHERE role IS NOT NULL AND role != '' ORDER BY role")
        roles = [r['role'] for r in cur.fetchall()]
    finally:
        conn.close()

    return {'grades': grades, 'classes': classes, 'roles': roles}
