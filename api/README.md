# API

A read-only FastAPI app that serves the analysis tables in the `marts` schema. For the pipeline that builds them, see the [technical guide](../docs/technical.md).

## Running it

From the repository root, with the virtual environment active and `.env` filled in:

```powershell
pip install -r api/requirements.txt
uvicorn api.main:app --reload
```

| Address | What it shows |
|---|---|
| http://localhost:8000/docs | Every endpoint, with a form to try it |
| http://localhost:8000/openapi.json | The API description for tools and code generators |

There is no page at `/`, so opening http://localhost:8000 returns 404.

## Endpoints

Every endpoint returns JSON. All use `GET`, except `/fit`.

| Endpoint | Parameters | Returns |
|---|---|---|
| `/health` | | `{"ok": true}` while the app is running. It does not check the database |
| `/skills/trending` | `role`, `limit` | The most requested skills, with the share of jobs that ask for each |
| `/skills/rising` | `role` | Jobs per skill in the last 28 days, compared with the 28 days before |
| `/skills/pairs` | `role`, `limit` | Skills that are most often asked for together |
| `/salaries` | `role`, `skill` | Yearly salary quartiles in US dollars |
| `/jobs` | `q`, `role`, `skill`, `page`, `page_size` | Active jobs without duplicates, newest first |
| `POST /fit` | `skills`, `role` in the body | How many jobs match these skills, and what to learn next |
| `/meta/filters` | | The roles and skills you can filter by |
| `/meta/summary` | `role` | Headline numbers: active jobs, companies, share with a salary and last refresh |
| `/meta/quality` | | Latest run and data quality for each source |

### Parameters

| Parameter | Default | Allowed values |
|---|---|---|
| `role` | `all` | `all`, or a role from `/meta/filters`, such as `data analyst` |
| `skill` | None | A skill from `/meta/filters`, such as `python`. `/salaries` also accepts `(all)` |
| `limit` | 20 | 1 to 50, or up to 250 for `/skills/pairs` |
| `q` | Empty | Text to find in the job title or company, up to 100 characters |
| `page` | 1 | 1 to 10,000 |
| `page_size` | 20 | 1 to 50 |

A role or skill that does not exist returns an empty result, not an error.

### `/skills/trending`

```
GET /skills/trending?role=data analyst&limit=1
```

```json
[{"skill": "sql", "jobs": 18, "role_jobs": 38, "share_pct": 47.4}]
```

`role_jobs` is the number of jobs in the role, and `share_pct` is the percentage of them that ask for the skill.

### `/skills/rising`

```json
[{"role_family": "web developer", "skill": "python", "recent": 167, "prior": 0, "growth_pct": null}]
```

`recent` and `prior` are the number of jobs in each 28-day period. `growth_pct` is `null` when `prior` is 0. Skills with fewer than 20 jobs across both periods are left out. The figures mean nothing until 8 weeks after `data_since` in `/meta/summary`, because older jobs were never collected.

### `/skills/pairs`

```json
[{"skill_a": "aws", "skill_b": "python", "jobs": 91}]
```

With `role=all`, `jobs` is the total across every role.

### `/salaries`

```
GET /salaries?role=web developer&skill=python
```

```json
[{"role_family": "web developer", "skill": "python", "n": 34,
  "p25_usd": 111619, "median_usd": 165650, "p75_usd": 210000}]
```

`n` is the number of jobs behind the figures. Show it next to them, because some groups have only a few jobs. The skill `(all)` covers every job in the role.

### `/jobs`

```
GET /jobs?q=engineer&skill=python&page=1&page_size=20
```

```json
{
  "total": 155,
  "page": 1,
  "page_size": 20,
  "items": [
    {
      "job_key": "remotive:123",
      "source": "remotive",
      "job_url": "https://remotive.com/...",
      "title": "Backend Engineer",
      "company": "Example Ltd",
      "location": "Worldwide",
      "is_remote": true,
      "role_family": "web developer",
      "job_type": "full_time",
      "posted_at": "2026-12-18T09:00:00+00:00",
      "salary_min_usd": 90000,
      "salary_max_usd": 120000,
      "salary_period_inferred": false,
      "skills": ["docker", "python"]
    }
  ]
}
```

The job above is made up. `total` is the number of matching jobs across all pages. The salary fields are `null` when the job has no usable salary. `salary_period_inferred` is `true` when the pay period was guessed from the size of the number.

When you show a job, name its `source` and link to its `job_url`.

### `POST /fit`

```json
{ "skills": ["python", "sql"], "role": "data analyst" }
```

`skills` can have up to 50 names of up to 50 characters. `role` is optional.

```json
{
  "jobs": 1137, "matched": 234, "coverage": 20.6,
  "learn": [{ "skill": "excel", "share_pct": 22.5, "extra_jobs": 169, "extra_pct": 14.9 }]
}
```

- A job matches when the given skills cover at least 60% of the skills it asks for. `coverage` is the percent of `jobs` that match.
- `learn` has up to 3 skills. `extra_jobs` is how many more jobs would match with that one skill, and `share_pct` is how many of the jobs ask for it.
- Only jobs with at least one known skill are counted, so `share_pct` is higher than in `/skills/trending`, which counts every active job.

### `/meta/filters`

```json
{"roles": ["ai automation", "data analyst"], "skills": ["aws", "c#"]}
```

Both lists are shortened here. Only roles and skills found in current jobs are included.

### `/meta/summary`

```json
{"active_jobs": 1907, "companies": 1054, "pct_with_salary": 27.6,
 "last_refresh_at": "2026-12-21T07:36:25.999522+00:00",
 "data_since": "2026-12-21T04:51:33.120000+00:00", "fx_as_of": "2026-12-21"}
```

The numbers above are examples. `data_since` is when collection started, and `fx_as_of` is the date of the exchange rates.

### `/meta/quality`

```json
[{"source": "himalayas", "last_run_status": "success",
  "last_run_at": "2026-12-21T07:36:25.999522+00:00", "active_jobs": 1175,
  "pct_with_salary": 47.1, "pct_with_3_skills": 9.3, "pct_duplicates": 12.2}]
```

The percentages are of the source's active jobs, including duplicates.

## Errors

| Status | Meaning |
|---|---|
| 422 | A parameter is outside its allowed values. The response says which one |
| 429 | More than 60 requests in a minute to one endpoint from the same IP address |
| 503 | The database cannot be reached, or every connection is busy |

## How it works

- **Cache:** results are kept in memory for 15 minutes, because the data changes only every 6 hours. New data can take up to 15 minutes to appear. Restart the app to clear the cache.
- **Connections:** each app process opens at most 5 database connections. Further requests wait up to 10 seconds for a free one. Dropped connections are reopened.
- **psycopg2, not psycopg 3:** Windows Smart App Control blocks psycopg 3 on the development computer.

## Deploying

[docs/deploy.md](../docs/deploy.md) has the steps for Render. For any other host:

Start command, from the repository root:

```bash
uvicorn api.main:app --host 0.0.0.0 --port $PORT
```

1. Set `DATABASE_URL`. The API only reads the `marts` tables and `public.fx_rates`, so a database user with read-only access to those is enough.
2. Set `ALLOWED_ORIGINS` to your website's address, for example `https://example.com`, with no slash at the end. Otherwise browsers block the website from calling the API.
3. Check how your host passes on visitor IP addresses. Behind a proxy, every visitor can appear to have the same address and share one rate limit. uvicorn's `--forwarded-allow-ips` option sets which proxies to trust. Do not trust every address (`*`) unless the app can be reached only through the proxy.

The cache and the rate limit are kept in memory, so each process has its own.

## Tests

```powershell
python -m pytest tests/test_api.py
```

The tests use a fake database. `tests/test_api_db.py` uses a real one, see [Running the tests](../docs/technical.md#running-the-tests).
