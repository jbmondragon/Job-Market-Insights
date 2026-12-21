import os
from queue import Empty, LifoQueue
from threading import Lock

# psycopg2, not psycopg 3: Windows Smart App Control blocks the psycopg 3 binary.
import psycopg2
from cachetools import TTLCache, cached
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from psycopg2.extras import RealDictCursor
from pydantic import BaseModel, Field, field_validator
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

load_dotenv()
RATE = "60/minute"
MAX_CONNECTIONS = 5

limiter = Limiter(key_func=get_remote_address)

app = FastAPI(title="Job Market Insights API", version="1.0")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(GZipMiddleware)
app.add_middleware(CORSMiddleware,
                   allow_origins=os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(","),
                   allow_methods=["GET", "POST"], allow_headers=["*"])

@app.exception_handler(psycopg2.OperationalError)
def database_unavailable(request: Request, exc: psycopg2.OperationalError):
    return JSONResponse({"detail": "Database unavailable, try again later"}, status_code=503)

# Connection slots. Each starts empty and connects on first use. psycopg2's own pool
# raises an error when it is full; here a request waits for a free slot instead.
_slots = LifoQueue()
for _ in range(MAX_CONNECTIONS):
    _slots.put(None)

def _connect():
    conn = psycopg2.connect(os.environ["DATABASE_URL"], connect_timeout=10,
                            cursor_factory=RealDictCursor)
    conn.autocommit = True  # never hold a lock that would block dbt
    return conn

def fetch(sql, params=()):
    try:
        conn = _slots.get(timeout=10)
    except Empty:
        raise HTTPException(503, "Server busy, try again later")
    try:
        for attempt in (1, 2):
            if conn is None or conn.closed:
                conn = _connect()
            try:
                with conn.cursor() as cur:
                    cur.execute(sql, params)
                    return [dict(r) for r in cur.fetchall()]
            except (psycopg2.OperationalError, psycopg2.InterfaceError):
                # The server drops idle connections: reconnect once.
                if attempt == 2 or not conn.closed:
                    raise
    finally:
        _slots.put(conn)

def cache(maxsize=512):  # data only changes every 6h
    return cached(TTLCache(maxsize=maxsize, ttl=900), lock=Lock())

def one_role(role):
    """None means every role, so a role dropdown can send 'all' to any endpoint."""
    return None if role in ("", "all") else role

@cache()
def _trending(role, limit):
    return fetch("""select skill, jobs, role_jobs, share_pct::float as share_pct
                    from marts.mart_skill_share
                    where role_family = %s order by jobs desc, skill limit %s""", (role or "all", limit))

@cache()
def _rising(role):
    return fetch("""select role_family, skill, recent, prior, growth_pct::float as growth_pct
                    from marts.mart_rising_skills
                    where role_family = %s
                    order by growth_pct desc nulls last, recent desc, skill""", (role or "all",))

@cache()
def _salaries(role, skill):
    return fetch("""select role_family, skill, n, p25_usd::int as p25_usd,
                           median_usd::int as median_usd, p75_usd::int as p75_usd
                    from marts.mart_salary_by_skill
                    where role_family = %(role)s
                      and (%(skill)s::text is null or skill = %(skill)s)
                    order by n desc, skill""", {"role": role or "all", "skill": skill})

@cache()
def _pairs(role, limit):
    # A job has exactly one role, so adding up the roles counts no job twice.
    return fetch("""select skill_a, skill_b, sum(jobs)::int as jobs
                    from marts.mart_skill_pairs
                    where %(role)s::text is null or role_family = %(role)s
                    group by 1, 2 order by jobs desc, skill_a, skill_b
                    limit %(limit)s""", {"role": role, "limit": limit})

@cache(maxsize=256)
def _jobs(text, role, skill, page, page_size):
    # Escape LIKE wildcards, so searching for "100%" finds that exact text
    escaped = text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    params = {"q": f"%{escaped}%" if text else None, "role": role, "skill": skill,
              "limit": page_size, "offset": (page - 1) * page_size}
    where = """where f.is_canonical and f.is_active
                 and (%(q)s::text is null or f.title ilike %(q)s or f.company ilike %(q)s)
                 and (%(role)s::text is null or f.role_family = %(role)s)
                 and (%(skill)s::text is null or exists (
                       select 1 from marts.int_job_skills s
                       where s.job_key = f.job_key and s.skill = %(skill)s))"""
    total = fetch(f"select count(*) as n from marts.fct_jobs f {where}", params)[0]["n"]
    items = fetch(f"""select f.job_key, f.source, f.job_url, f.title, f.company,
                             f.location_raw as location, f.is_remote, f.role_family, f.job_type, f.posted_at,
                             f.salary_min_usd::int as salary_min_usd, f.salary_max_usd::int as salary_max_usd,
                             f.salary_period_inferred,
                             array(select s.skill from marts.int_job_skills s
                                   where s.job_key = f.job_key order by s.skill) as skills
                      from marts.fct_jobs f {where}
                      order by f.posted_at desc nulls last, f.job_key
                      limit %(limit)s offset %(offset)s""", params)
    return {"total": total, "page": page, "page_size": page_size, "items": items}

@cache(maxsize=1)
def _filters():
    roles = fetch("""select distinct role_family from marts.fct_jobs
                     where is_canonical and is_active order by 1""")
    skills = fetch("select distinct skill from marts.int_job_skills order by 1")
    return {"roles": [r["role_family"] for r in roles], "skills": [s["skill"] for s in skills]}

@cache()
def _summary(role):
    return fetch("""select count(*) as active_jobs,
                           count(distinct lower(company)) as companies,
                           round(100.0 * count(*) filter (where salary_min_usd is not null or salary_max_usd is not null)
                                 / nullif(count(*), 0), 1)::float as pct_with_salary,
                           (select max(last_run_at) from marts.mart_quality
                            where last_run_status = 'success') as last_refresh_at,
                           (select min(first_seen_at) from marts.fct_jobs) as data_since,
                           (select min(as_of)::text from public.fx_rates) as fx_as_of
                    from marts.fct_jobs
                    where is_canonical and is_active
                      and (%(role)s::text is null or role_family = %(role)s)""", {"role": role})[0]

@cache(maxsize=1)
def _quality():
    return fetch("""select source, last_run_status, last_run_at, active_jobs,
                           pct_with_salary::float as pct_with_salary,
                           pct_with_3_skills::float as pct_with_3_skills,
                           pct_duplicates::float as pct_duplicates
                    from marts.mart_quality order by source""")

class FitRequest(BaseModel):
    skills: list[str] = Field(max_length=50)
    role: str = Field("all", max_length=50)

    @field_validator("skills")
    @classmethod
    def clean(cls, skills):
        if any(len(s) > 50 for s in skills):
            raise ValueError("A skill can have at most 50 characters")
        return sorted({s.strip().lower() for s in skills} - {""})

@cache()
def _fit(role, skills):
    # A job matches at 60% of its skills. Whole numbers (have * 10 >= total * 6) avoid rounding errors.
    # A skill's extra_jobs are the jobs that do not match yet, but would with that one skill.
    rows = fetch("""with jobs as (
                        select job_key, count(*) as total,
                               count(*) filter (where skill = any(%(skills)s::text[])) as have
                        from marts.int_job_skills
                        where %(role)s::text is null or role_family = %(role)s
                        group by job_key
                    ), totals as (
                        select count(*)::int as jobs,
                               count(*) filter (where have * 10 >= total * 6)::int as matched
                        from jobs
                    ), missing as (
                        select s.skill, count(*)::int as skill_jobs,
                               count(*) filter (where j.have * 10 < j.total * 6
                                                  and (j.have + 1) * 10 >= j.total * 6)::int as extra_jobs
                        from jobs j join marts.int_job_skills s using (job_key)
                        where s.skill <> all(%(skills)s::text[])
                        group by s.skill
                    )
                    select t.jobs, t.matched, m.skill, m.skill_jobs, m.extra_jobs
                    from totals t left join missing m on m.extra_jobs > 0
                    order by m.extra_jobs desc, m.skill_jobs desc, m.skill
                    limit 3""", {"role": role, "skills": list(skills)})
    jobs, matched = (rows[0]["jobs"], rows[0]["matched"]) if rows else (0, 0)
    def pct(n):
        return round(100 * n / jobs, 1) if jobs else 0.0
    return {"jobs": jobs, "matched": matched, "coverage": pct(matched),
            "learn": [{"skill": r["skill"], "share_pct": pct(r["skill_jobs"]),
                       "extra_jobs": r["extra_jobs"], "extra_pct": pct(r["extra_jobs"])}
                      for r in rows if r["skill"]]}

@app.get("/health")
def health():
    return {"ok": True}

@app.get("/skills/trending")
@limiter.limit(RATE)
def trending(request: Request, role: str = "all", limit: int = Query(20, ge=1, le=50)):
    return _trending(one_role(role), limit)

@app.get("/skills/rising")
@limiter.limit(RATE)
def rising(request: Request, role: str = "all"):
    return _rising(one_role(role))

@app.get("/skills/pairs")
@limiter.limit(RATE)
def pairs(request: Request, role: str = "all", limit: int = Query(20, ge=1, le=250)):
    return _pairs(one_role(role), limit)

@app.get("/salaries")
@limiter.limit(RATE)
def salaries(request: Request, role: str = "all", skill: str | None = None):
    """n is the number of jobs behind each figure. skill '(all)' covers the whole role."""
    return _salaries(one_role(role), skill or None)

@app.get("/jobs")
@limiter.limit(RATE)
def jobs(request: Request, q: str = Query("", max_length=100), role: str = "all",
         skill: str | None = None, page: int = Query(1, ge=1, le=10_000),
         page_size: int = Query(20, ge=1, le=50)):
    """Canonical, active jobs. q searches the title and company."""
    return _jobs(q.strip(), one_role(role), skill or None, page, page_size)

@app.post("/fit")
@limiter.limit(RATE)
def fit(request: Request, body: FitRequest):
    """How many jobs match these skills, and up to 3 skills that would add the most."""
    return _fit(one_role(body.role), tuple(body.skills))

@app.get("/meta/filters")
@limiter.limit(RATE)
def filters(request: Request):
    return _filters()

@app.get("/meta/summary")
@limiter.limit(RATE)
def summary(request: Request, role: str = "all"):
    """data_since is when collection started. fx_as_of is the date of the exchange rates."""
    return _summary(one_role(role))

@app.get("/meta/quality")
@limiter.limit(RATE)
def quality(request: Request):
    return _quality()
