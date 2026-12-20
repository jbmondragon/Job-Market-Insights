import os, time
from ingest.http import get_json
from ingest.upsert import upsert_jobs

URL = "https://himalayas.app/jobs/api"
PAGE_SIZE = 20
MAX_PAGES = int(os.getenv("HIMALAYAS_MAX_PAGES", "50"))  # up to 1,000 jobs per run

def fetch(conn, get=get_json):
    params = {"limit": PAGE_SIZE}
    fetched = upserted = 0
    for _ in range(MAX_PAGES):
        data = get(URL, params)
        jobs = data.get("jobs") or []
        if not jobs:
            break
        fetched += len(jobs)
        upserted += upsert_jobs(conn, "himalayas", [(j.get("guid"), j) for j in jobs])
        conn.commit()
        cursor = data.get("nextCursor")
        if not cursor:
            break
        params = {"limit": PAGE_SIZE, "cursor": cursor}
        time.sleep(1.5)
    return fetched, upserted