create table if not exists enriched.job_salary(
    job_key text primary key,
    salary_min numeric,
    salary_max numeric,
    currency text,
    period text,
    period_interferred boolean not null default false
);