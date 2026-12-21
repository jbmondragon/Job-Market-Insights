{{ config(indexes=[{'columns': ['role_family', 'skill']}]) }}

with w as (
  select role_family, skill,
    count(*) filter (where posted_at >= now() - interval '28 days') as recent,
    count(*) filter (where posted_at <  now() - interval '28 days'
                       and posted_at >= now() - interval '56 days') as prior
  from {{ ref('int_job_skills') }} group by 1, 2
)
select *, round(100.0 * (recent - prior) / nullif(prior, 0), 1) as growth_pct
from w where recent + prior >= 20
