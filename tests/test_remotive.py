import pytest
from ingest.sources import remotive
from ingest.errors import SkipRun

class FakeCursor:
    def __init__(self, recent):
        self.recent = recent
    def __enter__(self): return self
    def __exit__(self, *exc): return False
    def execute(self, sql, params=None): pass
    def fetchone(self):
        return (1,) if self.recent else None

class FakeConn:
    """Like a psycopg2 connection: SQL runs on a cursor, not the connection."""
    def __init__(self, recent):
        self.recent = recent
    def cursor(self): return FakeCursor(self.recent)
    def commit(self): pass

def test_skips_when_recently_fetched():
    with pytest.raises(SkipRun):
        remotive.fetch(FakeConn(recent=True), get=lambda *a, **k: {"jobs": []})

def test_saves_only_jobs_with_id_and_url(monkeypatch):
    saved = {}
    def fake_upsert(conn, src, rows):
        saved["rows"] = rows
        return len(rows)
    monkeypatch.setattr(remotive, "upsert_jobs", fake_upsert)
    feed = {"jobs": [
        {"id": 1, "url": "https://remotive.com/x"},
        {"id": 2, "url": ""},               # no link: skipped
        {"url": "https://remotive.com/y"},  # no id: skipped
    ]}
    fetched, upserted = remotive.fetch(FakeConn(recent=False), get=lambda *a, **k: feed)
    assert (fetched, upserted) == (3, 1)
    assert saved["rows"][0][0] == 1

def test_single_request_no_retry():
    calls = []
    def fake_get(url, params=None, retries=4):
        calls.append(retries)
        return {"jobs": []}
    remotive.fetch(FakeConn(recent=False), get=fake_get)
    assert calls == [1]