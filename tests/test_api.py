import psycopg2
import pytest

pytest.importorskip("fastapi")  # installed from api/requirements.txt
from fastapi.testclient import TestClient
from api import main

@pytest.fixture
def calls(monkeypatch):
    """Replaces the database and records each query's parameters."""
    recorded = []
    def fake_fetch(sql, params=()):
        recorded.append((sql, params))
        return [{"n": 0}] if "count(*) as n" in sql or "data_since" in sql else []
    monkeypatch.setattr(main, "fetch", fake_fetch)
    for fn in (main._trending, main._rising, main._salaries, main._pairs,
               main._jobs, main._filters, main._summary, main._quality, main._fit):
        fn.cache.clear()
    main.limiter.reset()
    return recorded

@pytest.fixture
def client():
    return TestClient(main.app)

@pytest.mark.parametrize("path", [
    "/health", "/skills/trending", "/skills/rising", "/skills/pairs", "/salaries",
    "/jobs", "/meta/filters", "/meta/summary", "/meta/quality"])
def test_endpoints_respond(client, calls, path):
    assert client.get(path).status_code == 200

@pytest.mark.parametrize("path", [
    "/jobs?page_size=51", "/jobs?page=0", "/skills/trending?limit=51",
    "/skills/trending?limit=-1", "/skills/pairs?limit=0"])
def test_out_of_range_values_are_rejected(client, calls, path):
    assert client.get(path).status_code == 422
    assert calls == []

def test_jobs_only_returns_canonical_active_jobs(client, calls):
    client.get("/jobs")
    assert len(calls) == 2
    assert all("f.is_canonical and f.is_active" in sql for sql, _ in calls)

def test_jobs_escapes_wildcards_and_pages(client, calls):
    client.get("/jobs", params={"q": "100%", "page": 3, "page_size": 10})
    assert calls[-1][1]["q"] == "%100\\%%"
    assert calls[-1][1]["offset"] == 20

@pytest.mark.parametrize("path", ["/skills/trending", "/skills/rising", "/salaries"])
def test_no_role_uses_the_all_rows(client, calls, path):
    client.get(path)
    params = calls[0][1]
    assert (params["role"] if isinstance(params, dict) else params[0]) == "all"

def test_repeat_requests_use_the_cache(client, calls):
    client.get("/skills/pairs?role=other")
    client.get("/skills/pairs?role=other")
    assert len(calls) == 1

def test_fit_cleans_the_skills(client, calls):
    client.post("/fit", json={"skills": [" SQL ", "sql", "Python", ""], "role": "data analyst"})
    assert calls[0][1] == {"role": "data analyst", "skills": ["python", "sql"]}

def test_fit_without_jobs(client, calls):
    body = client.post("/fit", json={"skills": ["sql"]}).json()
    assert body == {"jobs": 0, "matched": 0, "coverage": 0.0, "learn": []}

def test_fit_percentages(client, calls, monkeypatch):
    monkeypatch.setattr(main, "fetch", lambda sql, params: [
        {"jobs": 8, "matched": 3, "skill": "python", "skill_jobs": 4, "extra_jobs": 2}])
    assert client.post("/fit", json={"skills": ["sql"]}).json() == {
        "jobs": 8, "matched": 3, "coverage": 37.5,
        "learn": [{"skill": "python", "share_pct": 50.0, "extra_jobs": 2, "extra_pct": 25.0}]}

@pytest.mark.parametrize("skills", [["x" * 51], [str(n) for n in range(51)], "sql", None])
def test_fit_rejects_bad_skills(client, calls, skills):
    assert client.post("/fit", json={"skills": skills}).status_code == 422
    assert calls == []

def test_rate_limit(client, calls):
    codes = [client.get("/meta/quality").status_code for _ in range(61)]
    assert codes[:60] == [200] * 60 and codes[60] == 429

def test_fetch_reconnects_when_the_connection_was_dropped(monkeypatch):
    class Conn:
        def __init__(self, broken): self.broken, self.closed = broken, 0
        def cursor(self): return self
        def __enter__(self): return self
        def __exit__(self, *exc): return False
        def execute(self, sql, params):
            if self.broken:
                self.closed = 2
                raise psycopg2.OperationalError("connection dropped")
        def fetchall(self): return [{"ok": 1}]
    conns = iter([Conn(broken=True), Conn(broken=False)])
    slots = main.LifoQueue()
    slots.put(None)
    monkeypatch.setattr(main, "_slots", slots)
    monkeypatch.setattr(main, "_connect", lambda: next(conns))
    assert main.fetch("select 1") == [{"ok": 1}]
    assert slots.qsize() == 1

def test_database_down_returns_503(client, calls, monkeypatch):
    def down(sql, params=()):
        raise psycopg2.OperationalError("secret-host refused")
    monkeypatch.setattr(main, "fetch", down)
    r = client.get("/meta/quality")
    assert r.status_code == 503 and "secret-host" not in r.text
