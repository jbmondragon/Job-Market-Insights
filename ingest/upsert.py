# psycopg2, not psycopg 3: Windows Smart App Control blocks the psycopg 3 binary.
from psycopg2.extras import Json, execute_batch

SQL = """
insert into raw.jobs (source, external_id, payload)
values (%s, %s, %s)
on conflict (source, external_id) do update
  set payload = excluded.payload,
      last_seen_at = now()
"""

def upsert_jobs(conn, source, rows):
    """rows: list of (external_id, job_dict)"""
    rows = [(source, str(eid), Json(job)) for eid, job in rows if eid]
    if not rows:
        return 0
    with conn.cursor() as cur:
        execute_batch(cur, SQL, rows)  # 100 rows per round trip
    return len(rows)