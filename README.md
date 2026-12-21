# Job-Market-Insights

Job-Market-Insights collects job postings from public job-board APIs and shows which skills employers ask for, what they pay, and which skills go together. The results are served through a read-only web API and shown as charts on a website.

A scheduled pipeline refreshes the data every 6 hours:

```mermaid
flowchart LR
  A[Job board APIs] -->|ingest| B[(raw)]
  B -->|dbt| C[(staging)]
  C -->|enrich| D[(enriched)]
  C -->|dbt| E[(marts)]
  D -->|dbt| E
  E --> F[API]
  F --> G[Website]
```

| Stage | Folder | What it does |
|---|---|---|
| Ingest | `ingest/` | Fetches jobs from each source and saves the raw JSON |
| Transform | `transform/` | dbt models that clean the jobs and build the analysis tables |
| Enrich | `ingest/enrich.py` | Finds duplicate jobs, extracts skills and parses salaries |
| Serve | `api/` | FastAPI app that reads the analysis tables |
| Show | `web/` | Next.js website with the charts |

**Current status:** the pipeline, analysis tables, API and website pages are implemented. The AI step for skill extraction is not connected yet. See [Known limitations](#known-limitations).

## Contents

- [Requirements](#requirements)
- [Setup](#setup)
- [Running the pipeline](#running-the-pipeline)
- [Scheduled runs](#scheduled-runs)
- [Running the API](#running-the-api)
- [Running the website](#running-the-website)
- [Settings](#settings)
- [Job sources](#job-sources)
- [Enrichment](#enrichment)
- [Database](#database)
- [Running the tests](#running-the-tests)
- [Project layout](#project-layout)
- [Adding a job source](#adding-a-job-source)
- [Known limitations](#known-limitations)
- [Troubleshooting](#troubleshooting)

More detail is in the README of each part:

- [transform/README.md](transform/README.md): the dbt models and exchange rates
- [api/README.md](api/README.md): the API endpoints
- [web/README.md](web/README.md): the website
- [eval/README.md](eval/README.md): measuring skill extraction accuracy

## Requirements

- Python 3.14, the version the project is developed on. The scheduled pipeline runs on 3.12.
- A PostgreSQL database that accepts SSL connections, such as Supabase or Neon. dbt requires SSL.
- Node.js 20.9 or later, only for the website.
- Windows with PowerShell is the main development environment. The commands below are for PowerShell. On macOS or Linux, use `source .venv/bin/activate` and `export NAME=value`.

## Setup

Run every command from the repository root.

1. Create and activate a virtual environment, then install the dependencies:

   ```powershell
   python -m venv .venv
   .venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   pip install -r api/requirements.txt
   ```

   The second file adds the API's packages. Skip it if you only need the pipeline.

2. Copy `.env.example` to `.env` and fill in your database details (see [Settings](#settings)):

   ```powershell
   Copy-Item .env.example .env
   ```

   `.env` is listed in `.gitignore`. Never commit it.

3. Check that Python can reach the database. This prints the PostgreSQL version:

   ```powershell
   python -m ingest.test_connection
   ```

4. Create the tables:

   ```powershell
   python scripts/migrate.py
   ```

5. Load `.env` into your PowerShell session, then run the pipeline:

   ```powershell
   Get-Content .env | Where-Object { $_ -match '^\s*[^#\s][^=]*=' } | ForEach-Object { $k, $v = $_ -split '=', 2; Set-Item "env:$($k.Trim())" $v.Trim() }
   python -m scripts.pipeline
   ```

   dbt does not read `.env` itself, so load it once in each new PowerShell window.

## Running the pipeline

```powershell
python -m scripts.pipeline
```

It runs these steps in order and stops if one of them fails:

| Step | Command to run it alone | Result |
|---|---|---|
| 1. Ingest | `python -m ingest.run_all` | New and updated jobs in `raw.jobs` |
| 2. Exchange rates | `dbt seed` | `fx_rates` table |
| 3. Staging | `dbt run --select staging` | Cleaned jobs in `staging` |
| 4. Enrich | `python -m ingest.enrich` | Duplicates, skills and salaries in `enriched` |
| 5. Build and test | `dbt build` | Analysis tables in `marts`, with data tests |

Run the dbt commands from the `transform/` folder.

**Run only one pipeline at a time.** Two runs on the same database can block each other and fail. Before you run it on your computer, check that the [scheduled run](#scheduled-runs) is not active.

### Ingestion

Ingestion runs every source in `SOURCES` in `ingest/run_all.py`, one after another. For each source it:

1. Adds a row to `raw.ingest_runs` with status `running`.
2. Fetches pages from the API and saves each page to `raw.jobs`, committing after every page. If a later page fails, earlier pages stay saved.
3. Marks the run `success`, `skipped` or `failed`. For a failed run, the `error` column holds the full traceback.

A failing source does not stop the others, and it does not make the pipeline fail. Check `raw.ingest_runs` or the API's `/meta/quality` endpoint to see how each source did:

```sql
select id, source, status, started_at, finished_at, rows_fetched, rows_upserted
from raw.ingest_runs
order by id desc
limit 10;
```

You can run it again at any time. A job that is already in `raw.jobs` is updated, not duplicated, and its `last_seen_at` is set to the current time.

For a quick test, fetch fewer pages:

```powershell
$env:ARBEITNOW_MAX_PAGES="1"; $env:HIMALAYAS_MAX_PAGES="3"; python -m ingest.run_all
```

A variable set this way stays set until you close the PowerShell window. Clear it with `Remove-Item Env:ARBEITNOW_MAX_PAGES`.

## Scheduled runs

`.github/workflows/pipeline.yml` runs the pipeline on GitHub Actions every 6 hours, at 00:00, 06:00, 12:00 and 18:00 UTC. GitHub sometimes starts scheduled runs late. To start one by hand, open the **Actions** tab, choose **data-pipeline** and click **Run workflow**.

It needs these repository secrets (**Settings > Secrets and variables > Actions**): `DATABASE_URL`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` and `LLM_API_KEY`. `LLM_API_KEY` is not used yet, so it can be left out.

- **Migrations are not included.** After you merge a new migration, run `python scripts/migrate.py` yourself before the next scheduled run.
- Schedules run from the `main` branch, so changes take effect after they are merged.
- To run the latest code, always use **Run workflow**. **Re-run** on an old run uses the code from that time, and can rebuild the tables without newer columns.
- A run is stopped after 30 minutes.

## Running the API

```powershell
uvicorn api.main:app --reload
```

Open http://localhost:8000/docs to see and try every endpoint. The pipeline must have run at least once, so that the tables exist. See [api/README.md](api/README.md) for the endpoints and deployment.

## Running the website

Keep the API running, and use a second PowerShell window:

```powershell
cd web
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open http://localhost:3000. The install and copy steps are only needed the first time. See [web/README.md](web/README.md) for more.

## Settings

Set these in `.env` on your computer, or as environment variables on a server.

| Variable | Used by | Default | Value |
|---|---|---|---|
| `DATABASE_URL` | Everything except dbt | Required | Full connection string, for example `postgresql://user:password@host:5432/dbname?sslmode=require` |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | dbt | Required | The same database, split into parts |
| `ARBEITNOW_MAX_PAGES` | Ingestion | 5 | Most pages fetched from Arbeitnow per run |
| `HIMALAYAS_MAX_PAGES` | Ingestion | 50 | Most pages fetched from Himalayas per run, 20 jobs a page |
| `REMOTIVE_MIN_HOURS` | Ingestion | 5 | Hours to wait before calling Remotive again |
| `LLM_MAX_CALLS` | Enrichment | 50 | Most AI calls per run. Has no effect until the AI step is connected |
| `LLM_API_KEY` | Not used yet | Empty | Leave empty |
| `ALLOWED_ORIGINS` | API | `http://localhost:3000` | Website addresses that may call the API from a browser, separated by commas |

The website has its own setting, `NEXT_PUBLIC_API_URL`, in `web/.env.local`. See [web/README.md](web/README.md#settings).

## Job sources

The project uses only free, public job APIs. It does not scrape websites. Before adding or changing a source, read its terms.

| Source | Endpoint | Paging | Key in `raw.jobs` | Docs |
|---|---|---|---|---|
| `arbeitnow` | `https://www.arbeitnow.com/api/job-board-api` | Follows the `links.next` URL until there is none | `slug` | [Arbeitnow job board API](https://www.arbeitnow.com/blog/job-board-api) |
| `himalayas` | `https://himalayas.app/jobs/api` | 20 jobs a page, follows `nextCursor` until there is none | `guid` | [Himalayas API](https://himalayas.app/api) |
| `remotive` | `https://remotive.com/api/remote-jobs` | One request per run, no paging. Skipped if fetched in the last 5 hours (`REMOTIVE_MIN_HOURS`) | `id` | [Remotive API](https://github.com/remotive-com/remote-jobs-api) |

The paged sources pause between pages: 1 second for Arbeitnow and 1.5 seconds for Himalayas.

All HTTP requests go through `ingest/http.py`, which:

- times out after 30 seconds and follows redirects;
- tries up to 4 times on network errors, HTTP 429 (rate limited) and 5xx responses, waiting 5, 10, 20 and then 40 seconds, or as long as a `Retry-After` header asks. Remotive is tried only once, to respect its rate limit;
- raises an error straight away on any other 4xx response.

`ingest/http.py` sends a `User-Agent` header so API owners can see who is calling. Replace the `YOUR-USERNAME` placeholder in it with a link to your copy of the repository.

## Enrichment

`ingest/enrich.py` reads the cleaned jobs and fills the `enriched` tables. Duplicates, dictionary skills and salaries are worked out again from scratch on every run, so changes to the rules apply to every job.

**Duplicates** (`ingest/dedupe.py`). Two postings count as the same job when all of these are true:

- the company name matches, ignoring case and endings such as "Inc" or "GmbH";
- the titles are at least 90% similar, ignoring words such as "remote" or "(m/w/d)";
- they were first seen within 14 days of each other.

The earliest posting becomes the canonical one. The analysis tables count only canonical jobs.

**Skills** (`ingest/skills.py`). The title and description are searched for the 21 skills in `ingest/skills.yaml`. Each skill has a list of spellings to look for, for example `postgresql: [postgresql, postgres, psql]`. To add a skill, add a line to that file and run the pipeline.

For jobs with fewer than 3 matches, an AI model can suggest more skills from the same list. This is not connected yet: `call_llm` in `ingest/llm.py` is a placeholder, and enrichment logs one warning and skips the step.

**Salaries** (`ingest/salary.py`). Himalayas gives salaries as numbers. For Remotive, the amount, currency and period are read from text such as `$60k - $80k per year`. If the text does not say whether pay is hourly, monthly or yearly, it is guessed from the size of the number and marked as inferred. Arbeitnow does not provide salaries. dbt then converts everything to US dollars per year.

## Database

| Schema | Written by | Contents |
|---|---|---|
| `raw` | Ingestion | Jobs exactly as the APIs returned them, and a log of each run |
| `staging` | dbt | Jobs from every source in one common format |
| `enriched` | Enrichment | Duplicates, skills and salaries |
| `marts` | dbt | Analysis tables. The API reads these |

`public` also holds `schema_migrations` and `fx_rates`. The API reads `fx_rates` for the date of the exchange rates. The `staging` and `marts` tables are described in [transform/README.md](transform/README.md).

### Raw tables

**`raw.jobs`**: one row per job posting, per source.

| Column | Type | Notes |
|---|---|---|
| `id` | bigserial | Primary key |
| `source` | text | Source name, for example `arbeitnow` |
| `external_id` | text | The job's ID at the source. Unique together with `source` |
| `payload` | jsonb | The job exactly as the API returned it |
| `fetched_at` | timestamptz | When the job was first saved |
| `last_seen_at` | timestamptz | When a run last saw the job |

**`raw.ingest_runs`**: one row per source, per run.

| Column | Type | Notes |
|---|---|---|
| `id` | bigserial | Primary key |
| `source` | text | Source name |
| `started_at`, `finished_at` | timestamptz | `finished_at` is empty while running |
| `status` | text | `running`, `success`, `failed` or `skipped`. A run that stays `running` was stopped before it finished |
| `rows_fetched`, `rows_upserted` | int | Jobs returned by the API, and jobs written |
| `error` | text | Python traceback when the run failed, or the reason it was skipped |

### Enriched tables

In these tables, `job_key` is the source and the job's ID, for example `remotive:2091179`.

| Table | One row per | Columns |
|---|---|---|
| `enriched.job_dedupe` | job | `job_key`, `canonical_job_key`, `similarity` (0 to 100) |
| `enriched.job_skills` | job and skill | `job_key`, `skill`, `method` (`dict` or `llm`) |
| `enriched.job_salary` | job with a salary | `job_key`, `salary_min`, `salary_max`, `currency`, `period`, `period_inferred` |
| `enriched.llm_skill_cache` | job description | `desc_hash`, `skills`, `created_at`. Avoids paying for the same AI call twice |

### Migrations

Migrations are plain SQL files in `migrations/`. They create the `raw` and `enriched` tables. dbt creates everything in `staging` and `marts`.

`scripts/migrate.py` applies the files in filename order. It records each one in `public.schema_migrations` and skips files already recorded there, so it is safe to run again. Each file runs in its own transaction: if a file fails, nothing from it is applied.

To change the schema:

1. Add a new file with the next number, for example `migrations/006_add_something.sql`. Never edit a file that has already been applied: the script does not run it again.
2. Write SQL that can run more than once safely, for example `create table if not exists` and `add column if not exists`.
3. Run `python scripts/migrate.py`.

## Running the tests

```powershell
python -m pytest
```

The tests in `tests/` use fakes instead of the job APIs and the database, so they need no network or `.env`. The API tests are skipped if the packages in `api/requirements.txt` are not installed.

`pytest.ini` limits pytest to the `tests/` folder. Without it, pytest would also import `ingest/test_connection.py`, which connects to the real database as soon as it is imported.

The data itself is checked by dbt tests, which run as part of the pipeline. See [transform/README.md](transform/README.md#tests).

## Project layout

```
.
├── .github/workflows/pipeline.yml  Runs the pipeline every 6 hours
├── api/                    FastAPI app
├── eval/                   Measures skill extraction accuracy
├── ingest/
│   ├── run_all.py          Runs every source and logs each run
│   ├── sources/            One module per job API
│   ├── http.py             Shared HTTP client with retries
│   ├── upsert.py           Writes jobs into raw.jobs
│   ├── enrich.py           Fills the enriched tables
│   ├── dedupe.py           Finds duplicate jobs
│   ├── skills.py           Finds skills using skills.yaml
│   ├── salary.py           Reads salaries from text
│   ├── llm.py              AI skill extraction (not connected yet)
│   ├── db.py               Opens a database connection from DATABASE_URL
│   └── test_connection.py  Prints the database version (not a test)
├── migrations/             SQL schema changes, applied in order
├── scripts/
│   ├── migrate.py          Applies new migrations
│   └── pipeline.py         Runs the whole pipeline
├── tests/                  pytest tests
├── transform/              dbt project
├── web/                    Next.js website
├── .env.example            Template for .env
├── pytest.ini
└── requirements.txt
```

## Adding a job source

1. Create `ingest/sources/<name>.py` with a `fetch(conn, get=get_json)` function that:
   - pages through the API using `get` (pass `ingest.http.get_json` as the default, so tests can replace it);
   - calls `upsert_jobs(conn, "<name>", [(job_id, job), ...])` for each page, then `conn.commit()`;
   - reads its page limit from an environment variable, such as `<NAME>_MAX_PAGES`;
   - pauses between pages with `time.sleep`;
   - returns `(fetched, upserted)`.
2. Add it to `SOURCES` in `ingest/run_all.py`.
3. Add tests to `tests/test_sources.py`. Use the existing `_no_db` helper, which fakes the database and the pauses and pins the page limit.
4. In `transform/models/staging/`, add `stg_<name>.sql` with the same columns, in the same order, as the other `stg_` models. Then add it to `int_jobs_unioned.sql` and to the accepted `source` values in `schema.yml`.
5. Add the source to the [Job sources](#job-sources) table above.

## Known limitations

- **Skill accuracy has not been measured yet.** The dictionary can also match a word used in another sense, such as "excel in your role". See [eval/README.md](eval/README.md).
- **Only the 21 skills in the dictionary are found.** Any other skill is not counted.
- **Growth figures need about 8 weeks of data.** They also count only active jobs, so growth is overstated as older jobs close.
- **Role families are broad.** They come from words in the job title. `web developer` includes any title with "engineer", such as "Field Engineer".
- **A job counts as active only if it was seen in the last 3 days.** Arbeitnow and Himalayas are read up to a page limit, so a job that moves past the last page read can be marked inactive while it is still open.
- **Salary ranges such as `$60-80k` are misread.** The minimum becomes 60, so it is left out.
- **Exchange rates are fixed** until someone updates `transform/seeds/fx_rates.csv`.

## Troubleshooting

**`ModuleNotFoundError: No module named 'httpx'` (or `dotenv`, or another package)**

The virtual environment is not active. Run `.venv\Scripts\Activate.ps1`. The prompt should then start with `(.venv)`.

**`ImportError: no pq wrapper available` ... `An Application Control policy has blocked this file`**

Windows Smart App Control blocks the compiled library that psycopg 3 (`import psycopg`) needs. Use psycopg2 (`import psycopg2`), as the rest of the project does. For JSON values, use `psycopg2.extras.Json`.

**`KeyError: 'DATABASE_URL'` or `DATABASE_URL is not set`**

Create `.env` from `.env.example` (see [Setup](#setup)), and run commands from the repository root.

**dbt: `Env var required but not provided: 'DB_HOST'`**

dbt does not read `.env`. Load it into the session with the command in step 5 of [Setup](#setup).

**dbt: `canceling statement due to statement timeout`**

Usually another pipeline run is using the same tables. Wait for it to finish, then run the pipeline again.

**dbt: `server does not support SSL, but SSL was required`**

The dbt profile requires SSL. A local PostgreSQL without SSL is refused.

**`relation "marts.fct_jobs" does not exist`**

The pipeline has not finished on this database yet. Run `python -m scripts.pipeline`.

**`column "role_family" does not exist`** (or another column that is in the dbt model)

An older version of the code rebuilt the tables, usually because an old GitHub Actions run was started again with **Re-run**. Start a new run with **Run workflow** on `main`.

**uvicorn: `Could not import module "main"`**

Run `uvicorn api.main:app --reload` from the repository root, or `uvicorn main:app --reload` from inside `api/`.

**A run fetches fewer pages than expected**

Check whether a page limit is still set from an earlier command:

```powershell
Get-ChildItem Env: | Where-Object Name -like '*_MAX_PAGES'
```

## License

See [LICENSE](LICENSE).
