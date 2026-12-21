import hashlib, logging, os
from psycopg2.extras import Json
from ingest.db import get_conn
from ingest.skills import extract_dict, ALLOWED
from ingest.dedupe import find_duplicates
from ingest.salary import parse_salary
from ingest import llm

log = logging.getLogger("enrich")
LLM_MAX_CALLS = int(os.getenv("LLM_MAX_CALLS", "50"))

def run():
    with get_conn() as conn, conn.cursor() as cur:
        cur.execute("""select job_key, company, title, description_text, first_seen_at from staging.int_jobs_unioned""")
        cols = ["job_key", "company", "title", "description_text", "first_seen_at"]
        jobs = [dict(zip(cols, r)) for r in cur.fetchall()]

        # 1) Duplicates: full recompute (small data)
        dups = find_duplicates(jobs)
        cur.execute("truncate enriched.job_dedupe")
        cur.executemany("insert into enriched.job_dedupe values (%s, %s, %s)", [(k, c, s) for k, (c, s) in dups.items()])

        # 2) Dictionary skills: full recompute, so dictionary edits apply everywhere
        cur.execute("delete from enriched.job_skills where method = 'dict'")
        rows, needs_llm = [], []
        for j in jobs:
            found = extract_dict(f"{j['title']} {j['description_text']}")
            rows += [(j["job_key"], s, "dict") for s in found]
            if len(found) < 3 and j["description_text"]:
                needs_llm.append(j)
        cur.executemany("insert into enriched.job_skills values (%s,%s,%s) on conflict do nothing", rows)

        # 3) LLM fallback: cached and capped
        calls = 0
        for j in needs_llm:
            h = hashlib.sha256(j["description_text"].encode()).hexdigest()
            cur.execute("select skills from enriched.llm_skill_cache where desc_hash=%s", (h,))
            cached = cur.fetchone()
            if cached:
                skills = cached[0]
            elif calls < LLM_MAX_CALLS:
                try:
                    skills = llm.llm_skills(j["description_text"], ALLOWED)
                except Exception:
                    log.exception("LLM failed for %s", j["job_key"])
                    continue
                calls += 1
                cur.execute("insert into enriched.llm_skill_cache values (%s, %s) on conflict do nothing",
                            (h, Json(skills)))
            else:
                continue
            cur.executemany("insert into enriched.job_skills values (%s,%s,'llm') on conflict do nothing",
                            [(j["job_key"], s) for s in skills])

        # 4) Salaries: full recompute
        cur.execute("truncate enriched.job_salary")
        cur.execute("""select job_key, salary_raw, salary_min_raw, salary_max_raw,
                              salary_currency, salary_period
                       from staging.int_jobs_unioned""")
        out = []
        for key, raw, mn, mx, currency, per in cur.fetchall():
            if mn is not None or mx is not None:  # already structured (Himalayas)
                out.append((key, mn or mx, mx or mn, (currency or "USD").upper(), per or "annual", per is None))
            elif (p := parse_salary(raw)):
                out.append((key, *p))
        cur.executemany("""insert into enriched.job_salary
                           (job_key, salary_min, salary_max, currency, period, period_inferred)
                           values (%s,%s,%s,%s,%s,%s)""", out)

        conn.commit()
        log.info("jobs=%s dup_groups=%s llm_calls=%s", len(jobs),
                 len({c for c, _ in dups.values()}), calls)

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    run()