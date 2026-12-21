# transform (dbt)

This dbt project models the raw job data that the ingestion loads into PostgreSQL. For the full pipeline and setup, see the [main README](../README.md).

## Layout

| Path | What goes there | Built as | Schema |
|---|---|---|---|
| `models/staging/` | One view per raw table: unpacks the JSON `payload` into typed columns | view | `staging` |
| `models/marts/` | Tables for analysis, built from staging models | table | `marts` |
| `models/staging/sources.yml` | Declares `raw.jobs` and `raw.ingest_runs` as the source `raw` | | |
| `macros/generate_schema_name.sql` | Uses the schema names above as they are. Without it, dbt would name them `public_staging` and `public_marts` | | |

In a model, read the raw tables with `{{ source('raw', 'jobs') }}` and `{{ source('raw', 'ingest_runs') }}`.

## Marts

| Table | One row per | What it shows |
|---|---|---|
| `fct_jobs` | job | Every job, with its role family and yearly salary in USD |
| `int_job_skills` | job and skill | Skills of active jobs, without duplicates |
| `mart_skill_share` | role and skill | Share of the role's jobs that ask for the skill. Role `all` covers every job |
| `mart_rising_skills` | role and skill | Jobs posted in the last 28 days compared with the 28 days before |
| `mart_salary_by_skill` | role and skill | Salary quartiles in USD. Skill `(all)` covers the whole role. `n` is the number of jobs with a salary |
| `mart_skill_pairs` | role and skill pair | Jobs that ask for both skills |
| `mart_quality` | source | Latest run, active jobs, and the percentage with a salary, with 3 or more skills, and that are duplicates |

## Exchange rates

`seeds/fx_rates.csv` holds the US dollar value of one unit of each currency. `fct_jobs` uses it to convert salaries to USD. The rates are fixed: they stay the same until someone edits the file, and `as_of` is the date they were taken. A salary in a currency that is not in the file is left blank.

Rates by [Exchange Rate API](https://www.exchangerate-api.com).

## Connection

`profiles.yml` is in this folder and holds no secrets: it reads every connection detail from environment variables.

| Variable | Meaning |
|---|---|
| `DB_HOST` | Database host |
| `DB_PORT` | Port, usually `5432` |
| `DB_USER`, `DB_PASSWORD` | Login |
| `DB_NAME` | Database name |

The profile sets `sslmode: require`, which Neon needs. A local PostgreSQL without SSL refuses the connection with `server does not support SSL, but SSL was required`.

## Running dbt

dbt does not read `.env`, so load it into your PowerShell session first. From the repository root, with the virtual environment active:

```powershell
Get-Content .env | Where-Object { $_ -match '^\s*[^#\s][^=]*=' } | ForEach-Object { $k, $v = $_ -split '=', 2; Set-Item "env:$($k.Trim())" $v.Trim() }
cd transform
```

The variables stay set until you close the window. Then:

| Command | What it does |
|---|---|
| `dbt debug` | Checks the profile and the database connection |
| `dbt parse` | Checks the project files without connecting |
| `dbt run` | Builds the models |
| `dbt test` | Runs the data tests |
| `dbt build` | Runs models and tests in dependency order |

Run `python scripts/migrate.py` and the ingestion before `dbt run`, so the raw tables exist and have data.

dbt writes `target/`, `logs/` and `.user.yml` in this folder. All three are ignored by git.
