"""
PostgreSQL Diagnostic and Connection Verification Script for Craftly.
Checks if PostgreSQL server is running, tests connection credentials from .env,
and creates the 'craftly_db' database if it doesn't already exist.
"""
import os
import sys

# Simple, reliable .env parser (built-in standard library)
def load_env_file(filepath):
    if not os.path.exists(filepath):
        return
    with open(filepath, 'r', encoding='utf-8') as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith('#') and '=' in line:
                key, val = line.split('=', 1)
                os.environ.setdefault(key.strip(), val.strip())

# Load .env located in the same directory as this script
base_dir = os.path.dirname(os.path.abspath(__file__))
load_env_file(os.path.join(base_dir, '.env'))

db_name = os.environ.get('DB_NAME', 'craftly_db')
db_user = os.environ.get('DB_USER', 'postgres')
db_password = os.environ.get('DB_PASSWORD', '')
db_host = os.environ.get('DB_HOST', 'localhost')
db_port = os.environ.get('DB_PORT', '5432')

print("=" * 60)
print("Craftly - PostgreSQL Connection Check")
print("=" * 60)
print(f"Target Database : {db_name}")
print(f"Database User   : {db_user}")
print(f"Host / Port     : {db_host}:{db_port}")
print(f"Password Set?   : {'Yes (Length: ' + str(len(db_password)) + ')' if db_password and db_password != 'your_actual_password_here' else 'NO - Needs to be configured in backend/.env'}")
print("=" * 60)

if not db_password or db_password == 'your_actual_password_here':
    print("\n[ATTENTION] Please set your actual PostgreSQL password in:")
    print(f"  {os.path.join(base_dir, '.env')}")
    print("Replace 'your_actual_password_here' with your local PostgreSQL password.")
    sys.exit(2)

try:
    import psycopg2
    from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT
except ImportError:
    print("[ERROR] psycopg2-binary is not installed in Python.")
    sys.exit(1)

# Step 1: Attempt connection to default 'postgres' database to check server and credentials
print("\n[Step 1] Connecting to PostgreSQL server...")
try:
    conn = psycopg2.connect(
        dbname='postgres',
        user=db_user,
        password=db_password,
        host=db_host,
        port=db_port,
        connect_timeout=5
    )
    conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
    cursor = conn.cursor()
    cursor.execute("SELECT version();")
    ver = cursor.fetchone()
    print(f"[OK] Connected successfully to PostgreSQL server!")
    print(f"     Version: {ver[0].split(',')[0]}")
except psycopg2.OperationalError as e:
    err_msg = str(e).strip()
    print("[FAIL] Connection failed!")
    if "Connection refused" in err_msg or "Is the server running" in err_msg:
        print("\n[REASON] PostgreSQL server does not seem to be running on localhost:5432.")
        print("Please start your PostgreSQL service (e.g. from Windows Services: 'postgresql-x64-18' or pgAdmin).")
    elif "password authentication failed" in err_msg:
        print(f"\n[REASON] Password authentication failed for user '{db_user}'.")
        print("Please verify the password in backend/.env.")
    else:
        print(f"\n[DETAILS] {err_msg}")
    sys.exit(1)

# Step 2: Check if craftly_db exists, create if not
print(f"\n[Step 2] Checking if database '{db_name}' exists...")
try:
    cursor.execute(f"SELECT 1 FROM pg_database WHERE datname = '{db_name}';")
    exists = cursor.fetchone()
    if exists:
        print(f"[OK] Database '{db_name}' already exists.")
    else:
        print(f"Database '{db_name}' does not exist. Creating it now...")
        cursor.execute(f'CREATE DATABASE "{db_name}";')
        print(f"[OK] Database '{db_name}' created successfully!")
    cursor.close()
    conn.close()
except Exception as e:
    print(f"[FAIL] Failed checking/creating database '{db_name}': {e}")
    sys.exit(1)

# Step 3: Verify direct connection to craftly_db
print(f"\n[Step 3] Verifying direct connection to '{db_name}'...")
try:
    test_conn = psycopg2.connect(
        dbname=db_name,
        user=db_user,
        password=db_password,
        host=db_host,
        port=db_port,
        connect_timeout=5
    )
    test_conn.close()
    print(f"[OK] Connection to '{db_name}' verified successfully! Everything is ready for Django migrations.")
except Exception as e:
    print(f"[FAIL] Could not connect to '{db_name}': {e}")
    sys.exit(1)

print("\n" + "=" * 60)
print("ALL POSTGRESQL CHECKS PASSED SUCCESSFULLY!")
print("=" * 60)
