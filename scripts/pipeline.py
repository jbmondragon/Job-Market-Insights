import subprocess, sys
from ingest import run_all, enrich

DBT = ["dbt", "--project-dir", "transform", "--profiles-dir", "transform"]

def dbt(*args):
    subprocess.run(DBT[:1] + list(args) + DBT[1:], check=True)

if name == "main":
    run_all.main()                         
    dbt("seed")                            
    dbt("run", "--select", "staging")       
    enrich.run()                            
    dbt("build")                            