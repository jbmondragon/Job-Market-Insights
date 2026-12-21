{{ config(indexes=[{'columns': ['role_family', 'skill']}]) }}

-- Yearly USD salary quartiles, using the midpoint of each job's range.
-- role_family = 'all' covers every role.
-- skill = '(all)' covers every job in the role, including jobs with no detected skills.
with paid as (
  select job_key, role_family, (salary_min_usd + salary_max_usd) / 2 as salary_usd
  from {{ ref('fct_jobs') }}
  where is_canonical and is_active
    and salary_min_usd is not null and salary_max_usd is not null
),
job_skill as (
  select p.role_family, s.skill, p.salary_usd
  from paid p
  join {{ ref('int_job_skills') }} s using (job_key)
  union all
  select role_family, '(all)', salary_usd from paid
)
select coalesce(role_family, 'all') as role_family, skill, count(*) as n,
       round((percentile_cont(0.25) within group (order by salary_usd))::numeric) as p25_usd,
       round((percentile_cont(0.5)  within group (order by salary_usd))::numeric) as median_usd,
       round((percentile_cont(0.75) within group (order by salary_usd))::numeric) as p75_usd
from job_skill
group by grouping sets ((role_family, skill), (skill))
