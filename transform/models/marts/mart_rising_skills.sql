{{ config(indexes=[{'columns': ['role_family', 'skill']}]) }}

-- role_family = 'all' covers every role.
with w as (
  select coalesce(role_family, 'all') as role_family, skill,
    count(*) filter (where posted_at >= now() - interval '28 days') as recent,
    count(*) filter (where posted_at <  now() - interval '28 days'
                       and posted_at >= now() - interval '56 days') as prior
  from {{ ref('int_job_skills') }}
  group by grouping sets ((role_family, skill), (skill))
)
select *, round(100.0 * (recent - prior) / nullif(prior, 0), 1) as growth_pct
from w where recent + prior >= 20
