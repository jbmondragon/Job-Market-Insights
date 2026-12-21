import os
import pathlib

# psycopg2, not psycopg 3: Windows Smart App Control blocks the psycopg 3 binary.
import psycopg2
from dotenv import load_dotenv

load_dotenv()
MIG_DIR = pathlib.Path(__file__).resolve().parent.parent / "migrations"

# The direct address if there is one, as in ingest/db.py.
conn = psycopg2.connect(os.getenv("DATABASE_URL_UNPOOLED") or os.environ["DATABASE_URL"], connect_timeout=10)
try:
    # Each "with conn" block is one transaction: commit on success, roll back on error.
    with conn, conn.cursor() as cur:
        cur.execute("""create table if not exists public.schema_migrations (
            filename text primary key, applied_at timestamptz default now())""")
        cur.execute("select filename from public.schema_migrations")
        applied = {row[0] for row in cur.fetchall()}

    for f in sorted(MIG_DIR.glob("*.sql")):
        if f.name in applied:
            continue
        print(f"Applying {f.name}")
        with conn, conn.cursor() as cur:
            cur.execute(f.read_text(encoding="utf-8"))
            cur.execute(
                "insert into public.schema_migrations (filename) values (%s)", (f.name,)
            )
    print("Migrations up to date.")
finally:
    conn.close()
