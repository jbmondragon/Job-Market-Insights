create schema if not exists raw;
create schema if not exists enriched;

create table if not exists raw.jobs (
  id           bigserial primary key,
  source       text not null,
  external_id  text not null,
  payload      jsonb not null,
  fetched_at   timestamptz not null default now(),
  unique (source, external_id)
);
create index if not exists idx_raw_jobs_fetched on raw.jobs (fetched_at);

create table if not exists raw.ingest_runs (
  id             bigserial primary key,
  source         text not null,
  started_at     timestamptz not null default now(),
  finished_at    timestamptz,
  status         text not null default 'running',  -- running | success | failed
  rows_fetched   int default 0,
  rows_upserted  int default 0,
  error          text
);
