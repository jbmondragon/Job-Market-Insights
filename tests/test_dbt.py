import pytest
from scripts.dbt import dbt_env

POOLED = "postgresql://owner:p%40ss@ep-x-pooler.neon.tech/neondb?sslmode=require"
DIRECT = "postgresql://owner:p%40ss@ep-x.neon.tech/neondb?sslmode=require"

def test_dbt_uses_the_direct_address(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", POOLED)
    monkeypatch.setenv("DATABASE_URL_UNPOOLED", DIRECT)
    assert dbt_env() == {"DBT_HOST": "ep-x.neon.tech", "DBT_PORT": "5432", "DBT_USER": "owner",
                         "DBT_PASSWORD": "p@ss", "DBT_NAME": "neondb", "DBT_SSLMODE": "require"}

@pytest.mark.parametrize("direct", [None, ""])
def test_dbt_falls_back_to_database_url(monkeypatch, direct):
    monkeypatch.setenv("DATABASE_URL", "postgresql://u:p@db.example:6000/jobs")
    if direct is None: monkeypatch.delenv("DATABASE_URL_UNPOOLED", raising=False)
    else: monkeypatch.setenv("DATABASE_URL_UNPOOLED", direct)
    env = dbt_env()
    assert (env["DBT_HOST"], env["DBT_PORT"], env["DBT_NAME"]) == ("db.example", "6000", "jobs")
