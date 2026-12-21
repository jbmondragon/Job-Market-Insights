import subprocess
from ingest import run_all, enrich

DBT = ["dbt", "--project-dir", "transform", "--profiles-dir", "transform"]

def dbt(*args):
    subprocess.run(DBT[:1] + list(args) + DBT[1:], check=True)

def main():
    run_all.main()
    dbt("seed")
    dbt("run", "--select", "staging")  # enrich reads staging.int_jobs_unioned
    enrich.run()
    dbt("build")                       # marts read the enriched tables

if __name__ == "__main__":
    main()
