"""
Test script to verify Django connection to PostgreSQL craftly_db.
"""
import os
import sys
import django

# Setup Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.db import connection
from django.conf import settings

def test_connection():
    db_config = settings.DATABASES['default']
    print("=" * 60)
    print("Testing Django Connection to PostgreSQL")
    print("=" * 60)
    print(f"Engine   : {db_config['ENGINE']}")
    print(f"Database : {db_config['NAME']}")
    print(f"User     : {db_config['USER']}")
    print(f"Host     : {db_config['HOST']}:{db_config['PORT']}")
    print("=" * 60)

    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT version();")
            version = cursor.fetchone()
            cursor.execute("SELECT current_database(), current_user;")
            db, user = cursor.fetchone()

            print("\n[SUCCESS] Django connected to PostgreSQL successfully!")
            print(f"Connected Database : {db}")
            print(f"Connected User     : {user}")
            print(f"PostgreSQL Version : {version[0].split(',')[0]}")
            return True
    except Exception as e:
        print("\n[ERROR] Connection failed!")
        print(f"Details: {e}")
        return False

if __name__ == '__main__':
    success = test_connection()
    sys.exit(0 if success else 1)
