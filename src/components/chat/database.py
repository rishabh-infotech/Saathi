"""PostgreSQL persistence for Saathi accounts and login sessions."""

import os
from contextlib import contextmanager
from typing import Iterator
from urllib.parse import urlsplit, urlunsplit

import psycopg
from psycopg.rows import dict_row


def _database_url() -> str:
    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        raise RuntimeError(
            "DATABASE_URL is not configured. Add it to the backend .env file before starting Saathi."
        )
    # The Supabase Session Pooler (5432) has a very small fixed connection
    # limit. Saathi handles short API requests and WebRTC signal polling, so
    # use its Transaction Pooler (6543) instead. This preserves the existing
    # hostname, credentials, database, and SSL options in DATABASE_URL.
    parsed = urlsplit(database_url)
    if parsed.hostname and parsed.hostname.endswith(".pooler.supabase.com") and parsed.port == 5432:
        return urlunsplit((parsed.scheme, f"{parsed.netloc.rsplit(':', 1)[0]}:6543", parsed.path, parsed.query, parsed.fragment))
    return database_url


@contextmanager
def connect() -> Iterator[psycopg.Connection]:
    """Open a short-lived request connection and always release its Supabase slot."""
    connection = psycopg.connect(_database_url(), row_factory=dict_row)
    try:
        yield connection
    except Exception:
        connection.rollback()
        raise
    else:
        connection.commit()
    finally:
        connection.close()


def initialize_database() -> None:
    """Create Saathi's authentication tables and indexes when they do not exist."""
    with connect() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL CHECK (role IN ('patient', 'doctor')),
                created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        connection.execute("ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check")
        connection.execute("ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('patient', 'doctor', 'volunteer', 'admin'))")
        connection.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS account_role TEXT")
        connection.execute("UPDATE users SET account_role=role WHERE account_role IS NULL AND role <> 'admin'")
        # Administrators promoted before account_role existed were usually
        # patient accounts. Future promotions preserve their original role.
        connection.execute("UPDATE users SET account_role='patient' WHERE account_role IS NULL AND role='admin'")
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS sessions (
                token_hash TEXT PRIMARY KEY,
                user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        connection.execute("ALTER TABLE sessions ADD COLUMN IF NOT EXISTS active_role TEXT")
        connection.execute(
            "CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id)"
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS counselling_relationships (
                id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                doctor_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                patient_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'active', 'ended')),
                created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                accepted_at TIMESTAMPTZ,
                UNIQUE (doctor_id, patient_id)
            )
            """
        )
        connection.execute(
            "CREATE INDEX IF NOT EXISTS counselling_doctor_status_idx ON counselling_relationships(doctor_id, status)"
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS doctor_profiles (
                doctor_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                bio TEXT NOT NULL DEFAULT '',
                education TEXT NOT NULL DEFAULT '',
                experience_years INTEGER NOT NULL DEFAULT 0 CHECK (experience_years >= 0),
                rating NUMERIC(2, 1) NOT NULL DEFAULT 0 CHECK (rating >= 0 AND rating <= 5),
                review_count INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
                is_available BOOLEAN NOT NULL DEFAULT TRUE,
                updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        connection.execute("""CREATE TABLE IF NOT EXISTS calls (
            id UUID PRIMARY KEY, patient_id BIGINT NOT NULL REFERENCES users(id), doctor_id BIGINT REFERENCES users(id),
            kind TEXT NOT NULL CHECK (kind IN ('session','volunteer')), mode TEXT NOT NULL CHECK (mode IN ('audio','video')),
            status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting','active','ended')), scheduled_for TIMESTAMPTZ,
            created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, ended_at TIMESTAMPTZ
        )""")
        connection.execute("""CREATE TABLE IF NOT EXISTS call_signals (
            id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, call_id UUID NOT NULL REFERENCES calls(id) ON DELETE CASCADE,
            sender_id BIGINT NOT NULL REFERENCES users(id), payload JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
        )""")
        connection.execute("CREATE INDEX IF NOT EXISTS calls_doctor_status_idx ON calls(doctor_id, status)")
        connection.execute("ALTER TABLE calls ADD COLUMN IF NOT EXISTS connected_at TIMESTAMPTZ")
        connection.execute("ALTER TABLE calls ADD COLUMN IF NOT EXISTS last_activity_at TIMESTAMPTZ")
        connection.execute("ALTER TABLE doctor_profiles ADD COLUMN IF NOT EXISTS profile_image TEXT")
        connection.execute("""CREATE TABLE IF NOT EXISTS doctor_ratings (
            id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            doctor_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            patient_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            stars SMALLINT NOT NULL CHECK (stars BETWEEN 1 AND 5),
            created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE (doctor_id, patient_id)
        )""")
        connection.execute("""CREATE TABLE IF NOT EXISTS volunteer_profiles (
            volunteer_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            is_live BOOLEAN NOT NULL DEFAULT FALSE, bio TEXT NOT NULL DEFAULT 'Here to listen with care.', updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
        )""")
        connection.execute("""
            CREATE TABLE IF NOT EXISTS communities (
                id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                name TEXT NOT NULL UNIQUE,
                created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        """)
        connection.execute("""
            CREATE TABLE IF NOT EXISTS community_members (
                community_id BIGINT NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
                user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                member_role TEXT NOT NULL CHECK (member_role IN ('user', 'admin')),
                joined_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                UNIQUE (community_id, user_id)
            )
        """)
        connection.execute("CREATE INDEX IF NOT EXISTS community_members_group_role_idx ON community_members(community_id, member_role)")
        connection.execute("""
            CREATE TABLE IF NOT EXISTS community_member_removals (
                user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                removed_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
                removed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        """)
        connection.execute("""
            CREATE TABLE IF NOT EXISTS community_messages (
                id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                community_id BIGINT REFERENCES communities(id) ON DELETE CASCADE,
                user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                parent_id BIGINT REFERENCES community_messages(id) ON DELETE CASCADE,
                body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1500),
                created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        """)
        connection.execute("ALTER TABLE community_messages ADD COLUMN IF NOT EXISTS community_id BIGINT REFERENCES communities(id) ON DELETE CASCADE")
        # Existing prototype rows can remain untouched, but every new message
        # must be attached to exactly one private peer circle.
        connection.execute("""
            DO $$ BEGIN
                ALTER TABLE community_messages
                ADD CONSTRAINT community_messages_require_circle
                CHECK (community_id IS NOT NULL) NOT VALID;
            EXCEPTION WHEN duplicate_object THEN NULL;
            END $$;
        """)
        connection.execute("CREATE INDEX IF NOT EXISTS community_messages_parent_created_idx ON community_messages(parent_id, created_at)")
        connection.execute("CREATE INDEX IF NOT EXISTS community_messages_circle_created_idx ON community_messages(community_id, created_at)")
        connection.execute("""
            CREATE TABLE IF NOT EXISTS chat_model_events (
                id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                emotions JSONB NOT NULL,
                crisis_score NUMERIC(5,4) NOT NULL,
                recommended_stage TEXT NOT NULL,
                mood_value SMALLINT,
                created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        """)
        connection.execute("CREATE INDEX IF NOT EXISTS chat_model_events_user_created_idx ON chat_model_events(user_id, created_at DESC)")
        connection.execute("""
            CREATE TABLE IF NOT EXISTS mood_checkins (
                user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                checkin_date DATE NOT NULL DEFAULT CURRENT_DATE,
                value SMALLINT NOT NULL CHECK (value BETWEEN 1 AND 5),
                created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (user_id, checkin_date)
            )
        """)
        connection.execute("""
            CREATE TABLE IF NOT EXISTS community_reactions (
                id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                message_id BIGINT NOT NULL REFERENCES community_messages(id) ON DELETE CASCADE,
                user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                emoji TEXT NOT NULL CHECK (emoji IN ('❤️', '🤗', '🙏', '🌱', '💪')),
                created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                UNIQUE (message_id, user_id, emoji)
            )
        """)
