
import sys
import os
from pprint import pprint

# Add the src directory to the path
sys.path.append(os.path.join(os.getcwd(), 'servers', 'backend'))

from src import logic
from src.database import get_db_connection

def diagnostic():
    print("Checking students in database...")
    conn = get_db_connection('students')
    cursor = conn.cursor()
    cursor.execute("PRAGMA table_info(students)")
    columns = cursor.fetchall()
    print("Columns in 'students' table:")
    for col in columns:
        print(f"  - {col['name']} ({col['type']})")
    
    cursor.execute("SELECT * FROM students LIMIT 1")
    row = cursor.fetchone()
    if row:
        print("\nFirst student row keys:")
        print(row.keys())
        pprint(dict(row))
    else:
        print("\nNo students found in database.")
    conn.close()

    print("\nTesting get_all_students_with_history()...")
    students = logic.get_all_students_with_history()
    if students:
        print(f"Found {len(students)} students.")
        print("First student dictionary keys:")
        print(students[0].keys())
        pprint(students[0])
        
        # Test filtering
        from src.fastapi_main import _filter_students_list
        
        print("\nTesting _filter_students_list...")
        # Get a grade and class from the first student
        s = students[0]
        grade = str(s.get('grade'))
        className = s.get('className')
        role = s.get('role') or 'none'
        
        print(f"Filtering by grade={grade}...")
        filtered = _filter_students_list(students, None, None, grade, None, None)
        print(f"Results: {len(filtered)}")
        
        print(f"Filtering by className={className}...")
        filtered = _filter_students_list(students, None, None, None, className, None)
        print(f"Results: {len(filtered)}")

        print(f"Filtering by role={role}...")
        filtered = _filter_students_list(students, None, None, None, None, role)
        print(f"Results: {len(filtered)}")

if __name__ == "__main__":
    diagnostic()
