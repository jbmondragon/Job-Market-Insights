create table if not exists enriched.job_skills (
  job_key text not null,
  skill   text not null,
  method  text not null check (method in ('dict', 'llm')),
  primary key (job_key, skill)
);
create table if not exists enriched.job_dedupe (
  job_key           text primary key,
  canonical_job_key text not null,
  similarity        numeric
);
create table if not exists enriched.llm_skill_cache (
  desc_hash  text primary key,
  skills     jsonb not null,
  created_at timestamptz default now()
);
