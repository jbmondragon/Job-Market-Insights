import os, time
from ingest.http import get_json
from ingest.upsert import upsert_jobs

URL = "https://www.arbeitnow.com/api/job-board-api"
MAX_PAGES = int(os.getenv("ARBEITNOW_MAX_PAGES", "5"))

def fetch(conn, get=get_json):
    url, params = URL, {"page": 1}
    fetched = upserted = 0
    for _ in range(MAX_PAGES):
        data = get(url, params)
        jobs = data.get("data") or []
        if not jobs:
            break
        fetched += len(jobs)
        upserted += upsert_jobs(conn, "arbeitnow", [(j.get("slug"), j) for j in jobs])
        conn.commit()  # save each page, so a later failure keeps earlier pages
        nxt = (data.get("links") or {}).get("next")
        if not nxt:
            break
        url, params = nxt, None
        time.sleep(1)
    return fetched, upserted