-- 004 created this column with a misspelled name.
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'enriched' and table_name = 'job_salary'
               and column_name = 'period_interferred') then
    alter table enriched.job_salary rename column period_interferred to period_inferred;
  end if;
end $$;
