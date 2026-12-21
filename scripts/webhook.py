"""Tells HireFlow about jobs that are new since the previous pipeline run.

Off unless HIREFLOW_WEBHOOK_URL and WEBHOOK_SECRET are set. A failure is logged and never
stops the pipeline. HireFlow ignores jobs it already has, so sending twice is safe.
"""
import hashlib
import hmac
import json
import logging
import os
import time

import httpx
from psycopg2.extras import RealDictCursor

from ingest.db import get_conn

log = logging.getLogger("webhook")
BATCH = 50    # full descriptions are included, so keep each request small
ATTEMPTS = 3
TIMEOUT = 90  # a sleeping free server can take a minute to answer

NEW_JOBS = """
    select f.job_key as key, f.title, f.company, f.location_raw as location, f.source, f.job_url,
           f.posted_at, u.description_text as description,
           array_agg(s.skill order by s.skill) as skills
    from marts.fct_jobs f
    join marts.int_job_skills s using (job_key)  -- canonical, active jobs with a known skill
    join staging.int_jobs_unioned u using (job_key)
    where f.first_seen_at > %s and f.job_url is not null
    group by 1, 2, 3, 4, 5, 6, 7, 8
    order by f.posted_at desc nulls last, f.job_key"""

def enabled():
    return bool(os.getenv("HIREFLOW_WEBHOOK_URL") and os.getenv("WEBHOOK_SECRET"))

def last_run_end():
    """When the previous successful run finished. Call it before a new run starts."""
    conn = get_conn()
    try:
        with conn, conn.cursor() as cur:
            cur.execute("select max(finished_at) from raw.ingest_runs where status = 'success'")
            return cur.fetchone()[0]
    finally:
        conn.close()

def sign(body, secret):
    return hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()

def post(jobs):
    body = json.dumps({"jobs": jobs}, default=lambda value: value.isoformat()).encode()
    headers = {"Content-Type": "application/json", "X-Signature": sign(body, os.environ["WEBHOOK_SECRET"])}
    for attempt in range(1, ATTEMPTS + 1):
        try:
            r = httpx.post(os.environ["HIREFLOW_WEBHOOK_URL"], content=body, headers=headers, timeout=TIMEOUT)
            if r.status_code < 500 or attempt == ATTEMPTS:
                r.raise_for_status()
                return
        except httpx.TransportError:
            if attempt == ATTEMPTS:
                raise
        time.sleep(5 * attempt)

def send_new_jobs(since):
    if not enabled():
        return
    if since is None:
        log.info("First run on this database, so no jobs are sent")
        return
    sent = 0
    try:
        conn = get_conn()
        try:
            with conn, conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(NEW_JOBS, (since,))
                jobs = [dict(row) for row in cur.fetchall()]
        finally:
            conn.close()
        for i in range(0, len(jobs), BATCH):
            post(jobs[i:i + BATCH])
            sent += len(jobs[i:i + BATCH])
        log.info("Sent %s new jobs to HireFlow", sent)
    except Exception as e:  # the message can contain the address, so log only the type
        log.warning("Webhook stopped after %s jobs: %s", sent, type(e).__name__)
