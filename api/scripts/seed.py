"""
Database Seed Script.
Populates initial sample user data and dynamic content safely into PostgreSQL.
"""
import os
import sys
from pathlib import Path
from dotenv import load_dotenv

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

load_dotenv()

import psycopg
from psycopg.rows import dict_row
from werkzeug.security import generate_password_hash


def seed_users():
    """Seeds initial admin and regular user accounts if not present."""
    db_url = os.getenv("DATABASE_URL")
    if not db_url:
        print("ERROR: DATABASE_URL environment variable is not set.")
        sys.exit(1)

    admin_email = os.getenv("SEED_ADMIN_EMAIL", "admin@lirisha.com")
    user_email = os.getenv("SEED_USER_EMAIL", "user@example.com")
    seed_password = os.getenv("SEED_ADMIN_PASSWORD") or os.getenv("SEED_USER_PASSWORD")
    if not seed_password:
        print("ERROR: Set SEED_ADMIN_PASSWORD (and optionally SEED_USER_PASSWORD) "
              "in the environment before seeding. No default password is built in.")
        sys.exit(1)
    admin_password = generate_password_hash(
        os.getenv("SEED_ADMIN_PASSWORD") or seed_password, method="scrypt")
    user_password = generate_password_hash(
        os.getenv("SEED_USER_PASSWORD") or seed_password, method="scrypt")

    try:
        with psycopg.connect(db_url, row_factory=dict_row) as conn:
            with conn.cursor() as cursor:
                # Seed Admin
                cursor.execute("SELECT id FROM users WHERE email = %s", (admin_email,))
                existing_admin = cursor.fetchone()
                if not existing_admin:
                    cursor.execute("""
                        INSERT INTO users (email, password_hash, first_name, last_name, role, is_active)
                        VALUES (%s, %s, %s, %s, %s, true)
                    """, (admin_email, admin_password, "System", "Admin", "admin"))
                    print(f"Seeded admin user: {admin_email}")
                else:
                    cursor.execute("""
                        UPDATE users
                        SET password_hash = %s, role = 'admin', is_active = true
                        WHERE email = %s
                    """, (admin_password, admin_email))
                    print(f"Admin user {admin_email} updated with latest credentials.")

                # Seed Regular User
                cursor.execute("SELECT id FROM users WHERE email = %s", (user_email,))
                if not cursor.fetchone():
                    cursor.execute("""
                        INSERT INTO users (email, password_hash, first_name, last_name, role, is_active)
                        VALUES (%s, %s, %s, %s, %s, true)
                    """, (user_email, user_password, "John", "Doe", "user"))
                    print(f"Seeded standard user: {user_email}")
                else:
                    print(f"User {user_email} already exists.")

                conn.commit()
        print("User seeding finished successfully.")
    except Exception as e:
        print(f"ERROR seeding users: {e}")
        sys.exit(1)


def seed_data():
    """Seeds both core users and dynamic CMS content."""
    seed_users()
    try:
        from scripts.seed_dynamic_content import run_seeder
        run_seeder()
    except Exception as e:
        print(f"Warning running dynamic content seeder: {e}")


if __name__ == "__main__":
    seed_data()
