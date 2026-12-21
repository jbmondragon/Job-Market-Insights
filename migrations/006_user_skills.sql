create table if not exists public.user_skills (
  user_id uuid not null,
  skill text not null check (length(skill) between 1 and 50),
  primary key (user_id, skill)
);

-- Neon Auth's neon_auth schema only exists when Neon Auth is enabled.
-- Keep this table independent so the migration also works without Neon Auth.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'web_app') then
    create role web_app nologin;
  end if;
end $$;

grant usage on schema public to web_app;
grant select, insert, delete on public.user_skills to web_app;

alter table public.user_skills enable row level security;
drop policy if exists "own skills" on public.user_skills;
create policy "own skills" on public.user_skills to web_app
  using (user_id = nullif(current_setting('app.user_id', true), '')::uuid)
  with check (user_id = nullif(current_setting('app.user_id', true), '')::uuid);
