{{ config(indexes=[
    {'columns': ['job_key']},
    {'columns': ['is_canonical', 'is_active', 'role_family', 'posted_at']}
]) }}

with s as (
  select js.job_key,
         case js.period when 'hourly' then 2080 when 'weekly' then 52
                        when 'fortnightly' then 26 when 'monthly' then 12 else 1 end as mult,
         js.salary_min, js.salary_max, js.period_inferred, fx.usd_per_unit
  from {{ source('enriched', 'job_salary') }} js
  join {{ ref('fx_rates') }} fx on fx.currency = js.currency
),
s_usd as (
  select job_key, period_inferred,
         round(salary_min * mult * usd_per_unit) as min_usd,
         round(salary_max * mult * usd_per_unit) as max_usd
  from s
)
select
  u.job_key, u.source, u.title, u.company, u.location_raw, u.is_remote, u.job_url,
  u.posted_at, u.category, u.job_type, u.is_active, u.first_seen_at, u.last_seen_at,
  d.canonical_job_key, (u.job_key = d.canonical_job_key) as is_canonical,
  case when s_usd.min_usd between 5000 and 1000000 then s_usd.min_usd end as salary_min_usd,
  case when s_usd.max_usd between 5000 and 1000000 then s_usd.max_usd end as salary_max_usd,
  s_usd.period_inferred as salary_period_inferred,
  case
    when u.title ~* '(data|business|bi|reporting) analyst|analytics' then 'data analyst'
    when u.title ~* 'virtual assistant|executive assistant|admin(istrative)? assistant|\mva\M' then 'virtual assistant'
    when u.title ~* 'automation|\mai\M|machine learning|\mml\M|llm|prompt' then 'ai automation'
    when u.title ~* 'developer|engineer|front.?end|back.?end|full.?stack|\mweb\M' then 'web developer'
    else 'other'
  end as role_family
from {{ ref('int_jobs_unioned') }} u
left join {{ source('enriched', 'job_dedupe') }} d using (job_key)
left join s_usd using (job_key)