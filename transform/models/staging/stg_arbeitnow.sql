select
  'arbeitnow'                                   as source,
  external_id                                   as source_job_id,
  'arbeitnow:' || external_id                   as job_key,
  payload->>'title'                             as title,
  payload->>'company_name'                      as company,
  payload->>'location'                          as location_raw,
  coalesce((payload->>'remote')::boolean, false) as is_remote,
  payload->>'description'                       as description_html,
  payload->>'url'                               as job_url,
  to_timestamp((payload->>'created_at')::bigint) as posted_at,
  null::timestamptz                             as expires_at,
  payload->'tags'->>0                           as category,
  payload->'job_types'->>0                      as job_type,
  null::text as salary_raw, null::numeric as salary_min_raw, null::numeric as salary_max_raw,
  null::text as salary_currency, null::text as salary_period,
  fetched_at as first_seen_at, last_seen_at
from {{ source('raw', 'jobs') }}
where source = 'arbeitnow'