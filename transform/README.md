# transform (dbt)

This dbt project turns the raw job data into clean, tested tables for analysis. The [API](../api/README.md) reads them. For the full pipeline and setup, see the [main README](../README.md).

## Layout

| Path | What goes there | Built as | Schema |
|---|---|---|---|
| `models/staging/` | One `stg_` view per job source, which unpacks the JSON `payload` into typed columns, and `int_jobs_unioned`, which combines them | view, and table for `int_jobs_unioned` | `staging` |
| `models/marts/` | Tables for analysis, built from staging models | table | `marts` |
| `seeds/` | `fx_rates.csv`, the exchange rates | table | `public` |
| `tests/` | Data tests written as SQL queries | | |
| `models/staging/sources.yml` | Declares the `raw` and `enriched` tables that dbt reads but does not create | | |
| `macros/generate_schema_name.sql` | Uses the schema names above as they are. Without it, dbt would name them `public_staging` and `public_marts` | | |

In a model, read those tables with `{{ source('raw', 'jobs') }}` or `{{ source('enriched', 'job_skills') }}`, and other models with `{{ ref('fct_jobs') }}`.

## Build order

The marts need the `enriched` tables, and enrichment (`ingest/enrich.py`) needs `int_jobs_unioned`. So dbt runs twice, with enrichment in between:

1. `dbt seed` and `dbt run --select staging`
2. `python -m ingest.enrich`, from the repository root
3. `dbt build`

`python -m scripts.pipeline` does all of this in order.

## Staging

`int_jobs_unioned` has one row per job, with the same columns for every source. It adds:

| Column | Meaning |
|---|---|
| `job_key` | The source and the job's ID, for example `remotive:2091179`. Unique |
| `description_text` | The description without HTML tags |
| `is_active` | True if the job was seen in the last 3 days and has not expired |

## Marts

| Table | One row per | What it shows |
|---|---|---|
| `fct_jobs` | job | Every job, with its role family and yearly salary in USD |
| `int_job_skills` | job and skill | Skills of active jobs, without duplicates |
| `mart_skill_share` | role and skill | Share of the role's jobs that ask for the skill. Role `all` covers every job |
| `mart_rising_skills` | role and skill | Jobs posted in the last 28 days compared with the 28 days before. Role `all` covers every job |
| `mart_salary_by_skill` | role and skill | Salary quartiles in USD. Skill `(all)` covers the whole role, and role `all` covers every job. `n` is the number of jobs with a salary |
| `mart_skill_pairs` | role and skill pair | Jobs that ask for both skills |
| `mart_quality` | source | Latest run, active jobs, and the percentage with a salary, with 3 or more skills, and that are duplicates |

Every table except `fct_jobs` and `mart_quality` counts only active, canonical jobs. A canonical job is the first posting in a group of duplicates.

### Role families

`fct_jobs` sets `role_family` from words in the job title. The first match wins:

| Role family | Words in the title, for example |
|---|---|
| `data analyst` | data analyst, business analyst, analytics |
| `virtual assistant` | virtual assistant, executive assistant, VA |
| `ai automation` | automation, AI, machine learning, LLM |
| `web developer` | developer, engineer, front end, full stack |
| `other` | Everything else |

### Salaries

`fct_jobs` converts each salary to US dollars per year. Hourly pay is multiplied by 2,080, weekly by 52, fortnightly by 26 and monthly by 12. Results below $5,000 or above $1,000,000 are treated as errors and left blank.

`mart_salary_by_skill` uses the middle of each job's range, and only jobs with both a minimum and a maximum.

### Indexes

Each mart sets its indexes in its `config`, for example:

```sql
{{ config(indexes=[{'columns': ['role_family', 'skill']}]) }}
```

dbt creates them again on every build. Do not use a `create index if not exists` hook without an index name: PostgreSQL rejects it.

## Tests

`dbt build` stops the pipeline if a test fails. The tests are declared in the `schema.yml` files and in `tests/`:

- the key columns of `int_jobs_unioned` and every mart are unique and not empty;
- `source` and `role_family` contain only known values;
- no job has a minimum salary above its maximum.

A missing `posted_at` only gives a warning.

`dbt source freshness` is not part of the pipeline. It warns if no job has been seen for 12 hours and fails after 24. It checks all sources together, so it does not notice when only one of them stops working. Use `mart_quality` for that.

## Exchange rates

`seeds/fx_rates.csv` holds the US dollar value of one unit of each currency. `fct_jobs` uses it to convert salaries to USD. The rates are fixed: they stay the same until someone edits the file, and `as_of` is the date they were taken. A salary in a currency that is not in the file is left blank.

To update them, edit `usd_per_unit` and `as_of`, then run the pipeline. To add a currency, add a row. This query lists currencies that are missing:

```sql
select currency, count(*)
from enriched.job_salary
where currency not in (select currency from public.fx_rates)
group by 1
order by 2 desc;
```

Rates by [Exchange Rate API](https://www.exchangerate-api.com).

## Connection

`profiles.yml` is in this folder and holds no secrets: it reads every connection detail from environment variables.

| Variable | Meaning |
|---|---|
| `DB_HOST` | Database host |
| `DB_PORT` | Port, usually `5432` |
| `DB_USER`, `DB_PASSWORD` | Login |
| `DB_NAME` | Database name |

The profile sets `sslmode: require`, which hosted databases such as Supabase and Neon support. A local PostgreSQL without SSL refuses the connection with `server does not support SSL, but SSL was required`.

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
| `dbt seed` | Loads the exchange rates |
| `dbt run` | Builds the models |
| `dbt test` | Runs the data tests |
| `dbt build` | Loads the seed, then builds and tests the models in dependency order |
| `dbt source freshness` | Checks how recently jobs were seen |

On a new database, run `python scripts/migrate.py` and then `python -m scripts.pipeline` first, so that the tables dbt reads exist and have data.

dbt writes `target/`, `logs/` and `.user.yml` in this folder. All three are ignored by git.
