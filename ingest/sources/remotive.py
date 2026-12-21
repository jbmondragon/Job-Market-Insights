import os
from ingest.http import get_json
from ingest.upsert import upsert_jobs
from ingest.errors import SkipRun

URL = "https://remotive.com/api/remote-jobs"
MIN_HOURS = float(os.getenv("REMOTIVE_MIN_HOURS", "5"))  # 24h / 5h = max 4 fetches/day

def recently_fetched(conn):
    """True if Remotive was called in the last MIN_HOURS (success OR failure)."""
    with conn.cursor() as cur:
        cur.execute(
            """select 1 from raw.ingest_runs
               where source = 'remotive'
                 and status in ('success', 'failed')
                 and started_at > now() - %s * interval '1 hour'
               limit 1""",
            (MIN_HOURS,),
        )
        return cur.fetchone() is not None

def fetch(conn, get=get_json):
    if recently_fetched(conn):
        raise SkipRun(f"Remotive fetched within the last {MIN_HOURS}h")
    data = get(URL, None, retries=1)  # one request, no retry: respect the 2/min block
    jobs = data.get("jobs") or []
    rows = [(j.get("id"), j) for j in jobs if j.get("id") and j.get("url")]
    upserted = upsert_jobs(conn, "remotive", rows)
    conn.commit()
    return len(jobs), upserted