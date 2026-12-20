alter table raw.jobs add column if not exists last_seen_at timestamptz not null default now();
create index if not exists idx_raw_jobs_last_seen on raw.jobs (last_seen_at);