"""Promote an existing Saathi account to a community administrator.

Usage: python scripts/promote-community-admin.py member@example.com
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

from dotenv import load_dotenv
import psycopg


PROJECT_ROOT = Path(__file__).resolve().parents[1]
load_dotenv(PROJECT_ROOT / ".env")


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python scripts/promote-community-admin.py member@example.com")
    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        raise SystemExit("DATABASE_URL is missing from .env")
    email = sys.argv[1].strip().lower()
    with psycopg.connect(database_url) as connection:
        updated = connection.execute(
            """UPDATE users SET account_role=COALESCE(account_role, role), role='admin'
               WHERE email=%s RETURNING name, email""", (email,)
        ).fetchone()
        if updated:
            membership = connection.execute(
                "SELECT community_id FROM community_members WHERE user_id=(SELECT id FROM users WHERE email=%s)",
                (email,),
            ).fetchone()
            if membership:
                moderators = connection.execute(
                    "SELECT COUNT(*) FROM community_members WHERE community_id=%s AND member_role='admin'",
                    (membership[0],),
                ).fetchone()[0]
                if moderators >= 2:
                    raise SystemExit("The account was promoted, but its current circle already has two moderators. Move it to another circle before using Admin sign-in.")
                connection.execute(
                    "UPDATE community_members SET member_role='admin' WHERE user_id=(SELECT id FROM users WHERE email=%s)",
                    (email,),
                )
    if not updated:
        raise SystemExit(f"No account exists for {email}")
    print(f"{updated[0]} <{updated[1]}> can now use Admin sign-in.")


if __name__ == "__main__":
    main()
