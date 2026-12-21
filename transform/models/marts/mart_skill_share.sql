{{ config(indexes=[{'columns': ['role_family', 'skill']}]) }}

-- Share of each role's jobs that ask for a skill. role_family = 'all' covers every role.
with totals as (  -- from fct_jobs, so jobs with no detected skills still count
  select coalesce(role_family, 'all') as role_family, count(*) as role_jobs
  from {{ ref('fct_jobs') }}
  where is_canonical and is_active
  group by grouping sets ((role_family), ())
),
skills as (
  select coalesce(role_family, 'all') as role_family, skill, count(*) as jobs
  from {{ ref('int_job_skills') }}
  group by grouping sets ((role_family, skill), (skill))
)
select s.role_family, s.skill, s.jobs, t.role_jobs,
       round(100.0 * s.jobs / t.role_jobs, 1) as share_pct
from skills s
join totals t using (role_family)
