{{ config(indexes=[{'columns': ['role_family', 'skill']}]) }}

-- One row per job and skill, for canonical, active jobs only.
select f.job_key, f.role_family, s.skill, f.posted_at
from {{ ref('fct_jobs') }} f
join {{ source('enriched', 'job_skills') }} s using (job_key)
where f.is_canonical and f.is_active
