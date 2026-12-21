import pytest
from ingest import run_all
from ingest.errors import SkipRun
from ingest.sources import arbeitnow, himalayas, remotive

class FakeConn:
    def commit(self): pass

def _no_db(monkeypatch, module):
    monkeypatch.setattr(module, "upsert_jobs", lambda conn, src, rows: len(rows))
    monkeypatch.setattr(module.time, "sleep", lambda s: None)
    # MAX_PAGES is read from the environment at import; pin it so a shell
    # setting like ARBEITNOW_MAX_PAGES=1 cannot change the test result.
    monkeypatch.setattr(module, "MAX_PAGES", 10)

def test_arbeitnow_follows_next_link(monkeypatch):
    _no_db(monkeypatch, arbeitnow)
    pages = iter([
        {"data": [{"slug": "a"}, {"slug": "b"}], "links": {"next": "page2"}},
        {"data": [{"slug": "c"}], "links": {"next": None}},
    ])
    assert arbeitnow.fetch(FakeConn(), get=lambda url, params=None: next(pages)) == (3, 3)

def test_himalayas_stops_without_cursor(monkeypatch):
    _no_db(monkeypatch, himalayas)
    pages = iter([
        {"jobs": [{"guid": "1"}], "nextCursor": "abc"},
        {"jobs": [{"guid": "2"}], "nextCursor": None},
    ])
    assert himalayas.fetch(FakeConn(), get=lambda url, params=None: next(pages)) == (2, 2)

def test_empty_page_stops(monkeypatch):
    _no_db(monkeypatch, himalayas)
    assert himalayas.fetch(FakeConn(), get=lambda url, params=None: {"jobs": []}) == (0, 0)

class FakeCursor:
    def __init__(self, db): self.db = db
    def __enter__(self): return self
    def __exit__(self, *exc): return False
    def execute(self, sql, params=None): self.db.executed.append((sql, params))
    def fetchone(self): return self.db.row

class FakeDb:
    """Like a psycopg2 connection: it has no execute(), only its cursor does."""
    def __init__(self, row=None):
        self.row = row
        self.executed = []
    def cursor(self): return FakeCursor(self)
    def commit(self): pass
    def rollback(self): pass
    def close(self): pass

def test_remotive_fetches_once_and_drops_incomplete_jobs(monkeypatch):
    monkeypatch.setattr(remotive, "upsert_jobs", lambda conn, src, rows: len(rows))
    calls = []
    def get(url, params=None, retries=4):
        calls.append(retries)
        return {"jobs": [{"id": 1, "url": "u"}, {"id": 2}]}
    assert remotive.fetch(FakeDb(row=None), get=get) == (2, 1)
    assert calls == [1]

def test_remotive_skips_when_recently_fetched():
    def get(*args, **kwargs):
        raise AssertionError("must not call the API")
    with pytest.raises(SkipRun):
        remotive.fetch(FakeDb(row=(1,)), get=get)

def test_skipped_run_is_recorded(monkeypatch):
    db = FakeDb(row=(7,))
    monkeypatch.setattr(run_all, "get_conn", lambda: db)
    def fetch(conn):
        raise SkipRun("too soon")
    run_all.run_source("remotive", fetch)
    sql, params = db.executed[-1]
    assert "update raw.ingest_runs set status='skipped'" in sql
    assert "error=%s" in sql
    assert params == ("too soon", 7)
