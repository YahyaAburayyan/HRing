"""
Run after `alembic upgrade head` and `supabase db push` to create test accounts.
Usage: python seed.py
"""
import os
import httpx
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.environ["SUPABASE_URL"]
SERVICE_ROLE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]

HEADERS = {
    "apikey": SERVICE_ROLE_KEY,
    "Authorization": f"Bearer {SERVICE_ROLE_KEY}",
    "Content-Type": "application/json",
}

TEST_USERS = [
    {"email": "recruiter@hring.com", "password": "password123", "full_name": "Test Recruiter", "role": "recruiter"},
    {"email": "admin@hring.com", "password": "password123", "full_name": "HRing Admin", "role": "admin"},
]


def create_user(user: dict):
    # Create user via Supabase Admin API
    res = httpx.post(
        f"{SUPABASE_URL}/auth/v1/admin/users",
        headers=HEADERS,
        json={
            "email": user["email"],
            "password": user["password"],
            "email_confirm": True,
            "user_metadata": {"full_name": user["full_name"]},
        },
    )
    if res.status_code == 422 and "already" in res.text.lower():
        print(f"  ✓ {user['email']} already exists, skipping")
        return None
    res.raise_for_status()
    user_id = res.json()["id"]
    print(f"  ✓ Created {user['email']} (id: {user_id})")
    return user_id


def set_admin_role(user_id: str):
    # The trigger creates the profile row as 'recruiter'.
    # Update it to 'admin' via PostgREST.
    res = httpx.patch(
        f"{SUPABASE_URL}/rest/v1/profiles?id=eq.{user_id}",
        headers={**HEADERS, "Prefer": "return=minimal"},
        json={"role": "admin"},
    )
    res.raise_for_status()
    print(f"  ✓ Set role=admin for {user_id}")


if __name__ == "__main__":
    print("Seeding test users...")
    for user in TEST_USERS:
        uid = create_user(user)
        if uid and user["role"] == "admin":
            set_admin_role(uid)
    print("Done.")
