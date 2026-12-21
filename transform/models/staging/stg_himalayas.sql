select
  'himalayas'                                   as source,
  external_id                                   as source_job_id,
  'himalayas:' || external_id                   as job_key,
  payload->>'title'                             as title,
  payload->>'companyName'                       as company,
  coalesce(nullif((select string_agg(value, ', ')
     from jsonb_array_elements_text(payload->'locationRestrictions')), ''), 'Worldwide') as location_raw,
  true                                          as is_remote,
  payload->>'description'                       as description_html,
  payload->>'applicationLink'                   as job_url,
  to_timestamp((payload->>'pubDate')::bigint)   as posted_at,
  to_timestamp((payload->>'expiryDate')::bigint) as expires_at,
  payload->'categories'->>0                     as category,
  payload->>'employmentType'                    as job_type,
  null::text                                    as salary_raw,
  (payload->>'minSalary')::numeric              as salary_min_raw,
  (payload->>'maxSalary')::numeric              as salary_max_raw,
  payload->>'currency'                          as salary_currency,
  lower(payload->>'salaryPeriod')               as salary_period,
  fetched_at as first_seen_at, last_seen_at
from {{ source('raw', 'jobs') }}
where source = 'himalayas'