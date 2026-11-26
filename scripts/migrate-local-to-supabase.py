"""Safely copy the Saathi PostgreSQL data from a local database to Supabase.

The source database is read-only. The script never deletes or changes local
records. Run without --apply to preview the table counts first.
"""

from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path

import psycopg
from dotenv import load_dotenv
from psycopg import sql
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb


PROJECT_ROOT = Path(__file__).resolve().parents[1]
load_dotenv(PROJECT_ROOT / ".env")

TABLES = (
    "users",
    "sessions",
    "counselling_relationships",
    "doctor_profiles",
    "calls",
    "call_signals",
    "doctor_ratings",
    "volunteer_profiles",
    "communities",
    "community_members",
    "community_member_removals",
    "community_messages",
    "chat_model_events",
    "mood_checkins",
    "community_reactions",
)


def connect(url: str) -> psycopg.Connection:
    return psycopg.connect(url, row_factory=dict_row)


def columns(connection: psycopg.Connection, table: str) -> list[str]:
    rows = connection.execute(
        """SELECT column_name FROM information_schema.columns
           WHERE table_schema='public' AND table_name=%s ORDER BY ordinal_position""",
        (table,),
    ).fetchall()
    return [row["column_name"] for row in rows]


def json_columns(connection: psycopg.Connection, table: str) -> set[str]:
    rows = connection.execute(
        """SELECT column_name FROM information_schema.columns
           WHERE table_schema='public' AND table_name=%s AND udt_name IN ('json', 'jsonb')""",
        (table,),
    ).fetchall()
    return {row["column_name"] for row in rows}


def table_count(connection: psycopg.Connection, table: str) -> int:
    return connection.execute(sql.SQL("SELECT count(*) AS count FROM {}") .format(sql.Identifier(table))).fetchone()["count"]


def initialise_supabase(target_url: str) -> None:
    """Create the Saathi schema on a brand-new Supabase project."""
    os.environ["DATABASE_URL"] = target_url
    sys.path.insert(0, str(PROJECT_ROOT))
    from src.components.chat.database import initialize_database

    initialize_database()


def main() -> None:
    parser = argparse.ArgumentParser(description="Copy local Saathi PostgreSQL data into Supabase without deleting the source.")
    parser.add_argument("--apply", action="store_true", help="perform the copy; without this flag the script only previews")
    args = parser.parse_args()

    source_url = os.getenv("LOCAL_DATABASE_URL")
    target_url = os.getenv("DATABASE_URL")
    if not source_url:
        raise SystemExit("LOCAL_DATABASE_URL is missing from .env. It must point to your local saathi database.")
    if not target_url:
        raise SystemExit("DATABASE_URL is missing from .env. It must point to your Supabase Session pooler.")
    if source_url == target_url:
        raise SystemExit("LOCAL_DATABASE_URL and DATABASE_URL must be different databases.")

    initialise_supabase(target_url)
    with connect(source_url) as source, connect(target_url) as target:
        source_counts = {table: table_count(source, table) for table in TABLES}
        occupied = {table: table_count(target, table) for table in TABLES}
        print("Local records:")
        for table, count in source_counts.items():
            print(f"  {table}: {count}")

        non_empty = {table: count for table, count in occupied.items() if count}
        if non_empty:
            details = ", ".join(f"{table}={count}" for table, count in non_empty.items())
            raise SystemExit(f"Supabase already contains Saathi data ({details}). Migration stopped to prevent mixed or duplicated records.")
        if not args.apply:
            print("\nPreview only. Nothing was copied. Run again with --apply when these counts look right.")
            return

        for table in TABLES:
            source_columns = columns(source, table)
            target_columns = set(columns(target, table))
            copy_columns = [column for column in source_columns if column in target_columns]
            if not copy_columns:
                continue
            rows = source.execute(
                sql.SQL("SELECT {} FROM {}").format(
                    sql.SQL(", ").join(map(sql.Identifier, copy_columns)), sql.Identifier(table)
                )
            ).fetchall()
            if not rows:
                continue
            json_fields = json_columns(target, table)
            fallback_community_id = None
            if table == "community_messages":
                circle = target.execute("SELECT id FROM communities ORDER BY id LIMIT 1").fetchone()
                if not circle:
                    raise SystemExit("Cannot migrate community messages because no community circle was copied.")
                fallback_community_id = circle["id"]
            prepared_rows = [
                {
                    column: (
                        Jsonb(value)
                        if column in json_fields and isinstance(value, (dict, list))
                        else value
                    )
                    for column, value in row.items()
                }
                for row in rows
            ]
            if table == "community_messages":
                for row in prepared_rows:
                    if row.get("community_id") is None:
                        membership = target.execute(
                            "SELECT community_id FROM community_members WHERE user_id=%s", (row["user_id"],)
                        ).fetchone()
                        # Messages from the original single-group prototype did not
                        # have a circle. Put them in the author's circle when known.
                        row["community_id"] = membership["community_id"] if membership else fallback_community_id
            statement = sql.SQL("INSERT INTO {} ({}) OVERRIDING SYSTEM VALUE VALUES ({})").format(
                sql.Identifier(table),
                sql.SQL(", ").join(map(sql.Identifier, copy_columns)),
                sql.SQL(", ").join(sql.Placeholder(column) for column in copy_columns),
            )
            # Psycopg exposes executemany() on a cursor, not on Connection.
            with target.cursor() as cursor:
                cursor.executemany(statement, prepared_rows)
            print(f"Copied {len(prepared_rows)} rows: {table}")

        for table in TABLES:
            if "id" not in columns(target, table):
                continue
            sequence = target.execute("SELECT pg_get_serial_sequence(%s, 'id') AS sequence", (f"public.{table}",)).fetchone()["sequence"]
            if sequence:
                target.execute(sql.SQL("SELECT setval({}, COALESCE((SELECT max(id) FROM {}), 1), true)").format(sql.Literal(sequence), sql.Identifier(table)))
        target.commit()
    print("\nMigration completed. Your local database was not changed.")


if __name__ == "__main__":
    main()
