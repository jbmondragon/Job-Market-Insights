"""Runs dbt on the database in .env, for example: python -m scripts.dbt build"""
import os
import subprocess
import sys
from pathlib import Path

from psycopg2.extensions import parse_dsn

from ingest.db import database_url

PROJECT = Path(__file__).resolve().parent.parent / "transform"

def dbt_env():
    """dbt needs the address in parts (transform/profiles.yml), so split it here."""
    dsn = parse_dsn(database_url())
    return {"DBT_HOST": dsn["host"], "DBT_PORT": dsn.get("port", "5432"), "DBT_USER": dsn["user"],
            "DBT_PASSWORD": dsn["password"], "DBT_NAME": dsn["dbname"],
            "DBT_SSLMODE": dsn.get("sslmode", "require")}  # CI uses a database without SSL

def dbt(*args):
    exe = Path(sys.executable).with_name("dbt")  # the one installed next to this Python
    subprocess.run([str(exe), *args, "--project-dir", str(PROJECT), "--profiles-dir", str(PROJECT)],
                   env={**os.environ, **dbt_env()}, check=True)

if __name__ == "__main__":
    try:
        dbt(*sys.argv[1:])
    except subprocess.CalledProcessError as e:
        sys.exit(e.returncode)
