import hashlib, logging, os
from psycopg2.extras import Json, execute_batch
from ingest.db import get_conn
from ingest.skills import extract_dict, ALLOWED
from ingest.dedupe import find_duplicates
from ingest.salary import parse_salary
from ingest import llm

log = logging.getLogger("enrich")
LLM_MAX_CALLS = int(os.getenv("LLM_MAX_CALLS", "50"))
BATCH = 500  # rows per round trip; one at a time takes many minutes on a remote database

COLS = ["job_key", "company", "title", "description_text", "first_seen_at",
        "salary_raw", "salary_min_raw", "salary_max_raw", "salary_currency", "salary_period"]

def salary_row(j):
    mn, mx = j["salary_min_raw"], j["salary_max_raw"]
    if mn is not None or mx is not None:  # already structured (Himalayas)
        period = j["salary_period"]
        return (j["job_key"], mn or mx, mx or mn, (j["salary_currency"] or "USD").upper(),
                period or "annual", period is None)
    parsed = parse_salary(j["salary_raw"])
    return (j["job_key"], *parsed) if parsed else None

def llm_rows(conn, cur, jobs, cache):
    """Skills for jobs the dictionary barely matched: cached and capped."""
    rows, calls, enabled = [], 0, True
    for j in jobs:
        h = hashlib.sha256(j["description_text"].encode()).hexdigest()
        if h not in cache:
            if not enabled or calls >= LLM_MAX_CALLS:
                continue
            calls += 1  # failed calls count too, so an outage cannot exceed the cap
            try:
                cache[h] = llm.llm_skills(j["description_text"], ALLOWED)
            except NotImplementedError:
                log.warning("LLM is not connected, skipping LLM skills")
                calls, enabled = 0, False
                continue
            except Exception:
                log.exception("LLM failed for %s", j["job_key"])
                continue
            cur.execute("insert into enriched.llm_skill_cache values (%s, %s) on conflict do nothing",
                        (h, Json(cache[h])))
            conn.commit()  # keep paid results even if a later step fails
        rows += [(j["job_key"], s, "llm") for s in cache[h]]
    return rows, calls

def run():
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            # 1) Read, then commit straight away. An open transaction would keep
            # int_jobs_unioned locked, and dbt cannot replace a locked table.
            cur.execute(f"select {', '.join(COLS)} from staging.int_jobs_unioned")
            jobs = [dict(zip(COLS, r)) for r in cur.fetchall()]
            cur.execute("select desc_hash, skills from enriched.llm_skill_cache")
            cache = dict(cur.fetchall())
            conn.commit()

            # 2) Work everything out before touching the tables
            dups = find_duplicates(jobs)
            skills, needs_llm = [], []
            for j in jobs:
                found = extract_dict(f"{j['title']} {j['description_text']}")
                skills += [(j["job_key"], s, "dict") for s in found]
                if len(found) < 3 and j["description_text"]:
                    needs_llm.append(j)
            from_llm, calls = llm_rows(conn, cur, needs_llm, cache)
            salaries = [r for r in map(salary_row, jobs) if r]

            # 3) Write in one short transaction. Full recompute, so edits apply everywhere
            cur.execute("truncate enriched.job_dedupe")
            execute_batch(cur, "insert into enriched.job_dedupe values (%s, %s, %s)",
                          [(k, c, s) for k, (c, s) in dups.items()], page_size=BATCH)
            cur.execute("delete from enriched.job_skills where method = 'dict'")
            execute_batch(cur, "insert into enriched.job_skills values (%s, %s, %s) on conflict do nothing",
                          skills + from_llm, page_size=BATCH)
            cur.execute("truncate enriched.job_salary")
            execute_batch(cur, """insert into enriched.job_salary
                                  (job_key, salary_min, salary_max, currency, period, period_inferred)
                                  values (%s, %s, %s, %s, %s, %s)""", salaries, page_size=BATCH)
            conn.commit()
    finally:
        conn.close()
    log.info("jobs=%s dup_groups=%s llm_calls=%s", len(jobs),
             len({c for c, _ in dups.values()}), calls)

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    run()
