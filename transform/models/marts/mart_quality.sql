{{ config(indexes=[{'columns': ['source']}]) }}

-- One row per source. Percentages are of that source's active jobs, duplicates included.
with latest_run as (
  select distinct on (source) source, status as last_run_status, started_at as last_run_at
  from {{ source('raw', 'ingest_runs') }}
  order by source, started_at desc, id desc
),
skill_counts as (
  select job_key, count(*) as skills
  from {{ source('enriched', 'job_skills') }}
  group by 1
),
jobs as (
  select f.source, count(*) as active_jobs,
         count(*) filter (where f.salary_min_usd is not null or f.salary_max_usd is not null) as with_salary,
         count(*) filter (where k.skills >= 3) as with_3_skills,
         count(*) filter (where not f.is_canonical) as duplicates
  from {{ ref('fct_jobs') }} f
  left join skill_counts k using (job_key)
  where f.is_active
  group by 1
)
select r.source, r.last_run_status, r.last_run_at,
       coalesce(j.active_jobs, 0) as active_jobs,
       round(100.0 * j.with_salary   / j.active_jobs, 1) as pct_with_salary,
       round(100.0 * j.with_3_skills / j.active_jobs, 1) as pct_with_3_skills,
       round(100.0 * j.duplicates    / j.active_jobs, 1) as pct_duplicates
from latest_run r
left join jobs j using (source)
