"""Loads the invented jobs into a local test database. Refuses any other database."""
import json
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlparse

from dotenv import load_dotenv

from ingest.db import get_conn
from ingest.upsert import upsert_jobs


FIXTURES = Path(__file__).resolve().parent.parent / "tests" / "fixtures"


def local_database(url):
    host = urlparse(url).hostname
    return host in ("localhost", "127.0.0.1")


def convert_dates(source, job):
    now = datetime.now(timezone.utc)
    days = job.pop("_days_ago", 1)
    posted = now - timedelta(days=days)
    if source == "arbeitnow":
        job["created_at"] = int(posted.timestamp())
    elif source == "himalayas":
        job["pubDate"] = int(posted.timestamp())
        expiry_days = job.pop("expiryDateDays", 60)
        job["expiryDate"] = int((posted + timedelta(days=expiry_days)).timestamp())
    else:
        job["publication_date"] = posted.isoformat(timespec="seconds").replace("+00:00", "Z")
    return job


ID_FIELDS = {"arbeitnow": "slug", "himalayas": "guid", "remotive": "id"}


def main():
    load_dotenv()
    url = os.getenv("DATABASE_URL_UNPOOLED") or os.getenv("DATABASE_URL")
    if not url:
        raise RuntimeError("DATABASE_URL is required")
    if not local_database(url):
        raise RuntimeError("Fixture loading is allowed only for localhost or 127.0.0.1 databases")

    conn = get_conn()
    try:
        with conn:
            for source, id_field in ID_FIELDS.items():
                path = FIXTURES / f"{source}.json"
                rows = json.loads(path.read_text(encoding="utf-8"))
                converted = [convert_dates(source, dict(job)) for job in rows]
                upserted = upsert_jobs(conn, source, [(job[id_field], job) for job in converted])
                with conn.cursor() as cur:
                    cur.execute(
                        """insert into raw.ingest_runs
                           (source, status, finished_at, rows_fetched, rows_upserted)
                           values (%s, 'success', now(), %s, %s)""",
                        (source, len(converted), upserted),
                    )
        print("Loaded fixture jobs for arbeitnow, himalayas and remotive")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
