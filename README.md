# Job-Market-Insights

Job-Market-Insights collects job postings from public job-board APIs into PostgreSQL and models them with dbt.

The pipeline has three stages:

1. **Ingest** (`ingest/`): Python fetches jobs from each source and upserts the raw JSON into `raw.jobs`. Each run is logged in `raw.ingest_runs`.
2. **Migrate** (`migrations/`, `scripts/migrate.py`): plain SQL files create and change the database schema.
3. **Transform** (`transform/`): a dbt project that will turn the raw JSON into staging views and mart tables.

**Current status:** ingestion and migrations work. The dbt project is set up and declares the raw tables as sources, but it has no models yet.

## Contents

- [Requirements](#requirements)
- [Setup](#setup)
- [Running the ingestion](#running-the-ingestion)
- [Job sources](#job-sources)
- [Database](#database)
- [Running the tests](#running-the-tests)
- [dbt](#dbt)
- [Project layout](#project-layout)
- [Adding a job source](#adding-a-job-source)
- [Troubleshooting](#troubleshooting)

## Requirements

- Python 3.14 (the version the project is developed on).
- A PostgreSQL database. The project is set up for [Neon](https://neon.tech): the dbt profile requires SSL. Any PostgreSQL 14+ database works for ingestion.
- Windows with PowerShell is the main development environment. The commands below are for PowerShell; on macOS or Linux, use `source .venv/bin/activate` and `export NAME=value`.

## Setup

1. Create and activate a virtual environment, then install the dependencies:

   ```powershell
   python -m venv .venv
   .venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```

2. Copy `.env.example` to `.env` and fill in your database details:

   ```powershell
   Copy-Item .env.example .env
   ```

   | Variable | Used by | Value |
   |---|---|---|
   | `DATABASE_URL` | ingestion, migrations, connection check | Full connection string, for example `postgresql://user:password@host/dbname?sslmode=require` |
   | `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | dbt | The same database, split into parts |
   | `LLM_API_KEY` | not used yet | Leave empty |

   `.env` is listed in `.gitignore`. Never commit it.

3. Check that Python can reach the database:

   ```powershell
   python -m ingest.test_connection
   ```

   It prints the PostgreSQL version.

4. Create the tables:

   ```powershell
   python scripts/migrate.py
   ```

## Running the ingestion

```powershell
python -m ingest.run_all
```

This runs every source in `SOURCES` in `ingest/run_all.py`, one after another. For each source it:

1. Adds a row to `raw.ingest_runs` with status `running`.
2. Fetches pages from the API and upserts each page into `raw.jobs`, committing after every page. If a later page fails, earlier pages stay saved.
3. Marks the run `success` with the row counts, or `failed` with the full traceback in the `error` column.

A failing source does not stop the other sources. Run it again at any time: a job already in `raw.jobs` is updated, not duplicated, and its `last_seen_at` is set to the current time.

To limit how many pages a run fetches, for example while testing, set these variables first:

| Variable | Default | Effect |
|---|---|---|
| `ARBEITNOW_MAX_PAGES` | 5 | Most pages fetched from Arbeitnow per run |
| `HIMALAYAS_MAX_PAGES` | 50 | Most pages fetched from Himalayas per run (20 jobs a page, so up to 1,000 jobs) |

```powershell
$env:ARBEITNOW_MAX_PAGES="1"; $env:HIMALAYAS_MAX_PAGES="3"; python -m ingest.run_all
```

A variable set this way stays set until you close the PowerShell window. Clear it with `Remove-Item Env:ARBEITNOW_MAX_PAGES`.

To see how recent runs went:

```sql
select id, source, status, started_at, finished_at, rows_fetched, rows_upserted
from raw.ingest_runs
order by id desc
limit 10;
```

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
- retries up to 4 times on network errors, HTTP 429 (rate limited) and 5xx responses, waiting 5, 10, 20 and then 40 seconds, or as long as a `Retry-After` header asks;
- raises an error straight away on any other 4xx response.

`ingest/http.py` sends a `User-Agent` header so API owners can see who is calling. Replace the `YOUR-USERNAME` placeholder in it with a link to your copy of the repository.

## Database

### Tables

All ingested data is in the `raw` schema. The `enriched` schema is created for later use.

**`raw.jobs`**: one row per job posting, per source.

| Column | Type | Notes |
|---|---|---|
| `id` | bigserial | Primary key |
| `source` | text | Source name, for example `arbeitnow` |
| `external_id` | text | The job's ID at the source. Unique together with `source` |
| `payload` | jsonb | The job exactly as the API returned it |
| `fetched_at` | timestamptz | When the job was first saved |
| `last_seen_at` | timestamptz | When a run last saw the job. Jobs that stop appearing have been taken down |

**`raw.ingest_runs`**: one row per source, per run.

| Column | Type | Notes |
|---|---|---|
| `id` | bigserial | Primary key |
| `source` | text | Source name |
| `started_at`, `finished_at` | timestamptz | `finished_at` is empty while running |
| `status` | text | `running`, `success`, `failed` or `skipped`. A run that stays `running` was stopped before it finished |
| `rows_fetched`, `rows_upserted` | int | Jobs returned by the API, and jobs written |
| `error` | text | Python traceback when the run failed, or the reason it was skipped |

### Migrations

Migrations are plain SQL files in `migrations/`. `scripts/migrate.py` applies them in filename order. It records each applied file in `public.schema_migrations` and skips files already recorded there, so it is safe to run again. Each file runs in its own transaction: if a file fails, nothing from it is applied and it is not recorded.

To change the schema:

1. Add a new file with the next number, for example `migrations/003_add_something.sql`. Never edit a file that has already been applied: the script does not run it again.
2. Write SQL that can run more than once safely, for example `create table if not exists` and `add column if not exists`.
3. Run `python scripts/migrate.py`.

## Running the tests

```powershell
python -m pytest
```

The tests are in `tests/`. They check how each source pages through results. They replace the API and the database with fakes, so they need no network or database and run in under a second.

`pytest.ini` limits pytest to the `tests/` folder. Without it, pytest would also import `ingest/test_connection.py`, which connects to the real database as soon as it is imported.

## dbt

The dbt project is in `transform/`. See [transform/README.md](transform/README.md) for how to run it.

## Project layout

```
.
├── ingest/
│   ├── run_all.py          Runs every source and logs each run
│   ├── sources/            One module per job API
│   ├── http.py             Shared HTTP client with retries
│   ├── upsert.py           Writes jobs into raw.jobs
│   ├── db.py               Opens a database connection from DATABASE_URL
│   └── test_connection.py  Prints the database version (not a test)
├── migrations/             SQL schema changes, applied in order
├── scripts/migrate.py      Applies new migrations
├── tests/                  pytest tests
├── transform/              dbt project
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
4. Add the source to the [Job sources](#job-sources) table above.

## Troubleshooting

**`ImportError: no pq wrapper available` ... `An Application Control policy has blocked this file`**

Windows Smart App Control blocks the compiled library that psycopg 3 (`import psycopg`) needs. Use psycopg2 (`import psycopg2`), as the rest of the project does. For JSON values, use `psycopg2.extras.Json`.

**A run or test fetches fewer pages than expected**

Check whether `ARBEITNOW_MAX_PAGES` or `HIMALAYAS_MAX_PAGES` is still set from an earlier command:

```powershell
Get-ChildItem Env: | Where-Object Name -like '*_MAX_PAGES'
```

**`KeyError: 'DATABASE_URL'` or `DATABASE_URL is not set`**

Create `.env` from `.env.example` (see [Setup](#setup)), and run commands from the repository root.

**dbt: `server does not support SSL, but SSL was required`**

The dbt profile requires SSL, as Neon does. A local PostgreSQL without SSL is refused. See [transform/README.md](transform/README.md).

## License

See [LICENSE](LICENSE).
