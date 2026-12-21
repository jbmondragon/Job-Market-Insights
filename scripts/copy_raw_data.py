"""Copies the collected jobs and the run log from an old database to the one in .env.

Only the raw tables are copied, because the pipeline rebuilds everything else from them.
Run scripts/migrate.py on the new database first. The old database is only read.
"""
import getpass
import os
import tempfile

# psycopg2, not psycopg 3: Windows Smart App Control blocks the psycopg 3 binary.
import psycopg2
from dotenv import load_dotenv
from psycopg2.extensions import make_dsn

TABLES = {
    "raw.jobs": "id, source, external_id, payload, fetched_at, last_seen_at",
    "raw.ingest_runs": "id, source, started_at, finished_at, status, rows_fetched, rows_upserted, error",
}

def count(cur, table):
    cur.execute(f"select count(*) from {table}")
    return cur.fetchone()[0]

def copy_table(old, new, table, columns):
    if count(new, table):
        raise SystemExit(f"{table} already has rows in the new database. Nothing was copied.")
    with tempfile.TemporaryFile() as f:
        old.copy_expert(f"copy (select {columns} from {table}) to stdout", f)
        f.seek(0)
        new.copy_expert(f"copy {table} ({columns}) from stdin", f)
    # The ids are copied too, so move the counter past them before new rows are added.
    new.execute(f"select setval(pg_get_serial_sequence('{table}', 'id'), max(id)) from {table}")
    before, after = count(old, table), count(new, table)
    if before != after:
        raise SystemExit(f"{table}: {before} rows in the old database but {after} copied. Nothing was saved.")
    print(f"{table}: {after} rows")

def main():
    load_dotenv()
    old_url = os.getenv("OLD_DATABASE_URL")
    if not old_url and os.getenv("DB_HOST"):  # left in .env from before dbt used DATABASE_URL
        old_url = make_dsn(host=os.environ["DB_HOST"], port=os.environ["DB_PORT"], user=os.environ["DB_USER"],
                           password=os.environ["DB_PASSWORD"], dbname=os.environ["DB_NAME"], sslmode="require")
    old_url = old_url or getpass.getpass("Old connection string (hidden): ")
    old_conn = psycopg2.connect(old_url.strip(), connect_timeout=10)
    new_conn = psycopg2.connect(os.getenv("DATABASE_URL_UNPOOLED") or os.environ["DATABASE_URL"], connect_timeout=10)
    try:
        print(f"From {old_conn.info.host} to {new_conn.info.host}")
        # One read-only snapshot, so both tables match even if a pipeline run starts.
        old_conn.set_session(isolation_level="REPEATABLE READ", readonly=True)
        with new_conn, old_conn.cursor() as old, new_conn.cursor() as new:  # all or nothing
            for table, columns in TABLES.items():
                copy_table(old, new, table, columns)
    finally:
        old_conn.close()
        new_conn.close()
    print("Done.")

if __name__ == "__main__":
    main()
