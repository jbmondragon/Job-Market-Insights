{{ config(materialized='table') }}

with unioned as (
  select * from {{ ref('stg_arbeitnow') }}
  union all select * from {{ ref('stg_himalayas') }}
  union all select * from {{ ref('stg_remotive') }}
)
select
  *,
  trim(regexp_replace(regexp_replace(description_html, '<[^>]+>', ' ', 'g'), '\s+', ' ', 'g'))
    as description_text,
  (expires_at is null or expires_at > now())
    and last_seen_at > now() - interval '3 days' as is_active
from unioned
