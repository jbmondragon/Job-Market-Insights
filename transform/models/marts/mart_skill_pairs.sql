{{ config(indexes=[{'columns': ['role_family', 'skill_a', 'skill_b']}]) }}

-- How many jobs ask for both skills. skill_a < skill_b, so each pair appears once per role.
select a.role_family, a.skill as skill_a, b.skill as skill_b, count(*) as jobs
from {{ ref('int_job_skills') }} a
join {{ ref('int_job_skills') }} b on a.job_key = b.job_key and a.skill < b.skill
group by 1, 2, 3
