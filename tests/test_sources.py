from ingest.sources import arbeitnow, himalayas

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