from ingest import run_all, enrich
from scripts import webhook
from scripts.dbt import dbt

def main():
    since = webhook.last_run_end() if webhook.enabled() else None
    run_all.main()
    dbt("seed")
    dbt("run", "--select", "staging")  # enrich reads staging.int_jobs_unioned
    enrich.run()
    dbt("build")                       # marts read the enriched tables
    webhook.send_new_jobs(since)

if __name__ == "__main__":
    main()
