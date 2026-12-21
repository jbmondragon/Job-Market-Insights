select
  'remotive'                                    as source,
  external_id                                   as source_job_id,
  'remotive:' || external_id                    as job_key,
  payload->>'title'                             as title,
  payload->>'company_name'                      as company,
  payload->>'candidate_required_location'       as location_raw,
  true                                          as is_remote,
  payload->>'description'                       as description_html,
  payload->>'url'                               as job_url,
  (payload->>'publication_date')::timestamp at time zone 'UTC' as posted_at,
  null::timestamptz                             as expires_at,
  payload->>'category'                          as category,
  nullif(payload->>'job_type', '')              as job_type,
  nullif(payload->>'salary', '')                as salary_raw,
  null::numeric as salary_min_raw, null::numeric as salary_max_raw,
  null::text as salary_currency, null::text as salary_period,
  fetched_at as first_seen_at, last_seen_at
from {{ source('raw', 'jobs') }}
where source = 'remotive'