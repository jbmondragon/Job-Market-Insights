import hashlib
import hmac
import json
from datetime import datetime, timezone

import httpx
import pytest
from scripts import webhook

SINCE = datetime(2027, 1, 1, tzinfo=timezone.utc)

class FakeConn:
    def __init__(self, rows): self.rows = rows
    def __enter__(self): return self
    def __exit__(self, *exc): return False
    def cursor(self, **kwargs): return self
    def execute(self, sql, params): self.params = params
    def fetchall(self): return self.rows
    def close(self): pass

@pytest.fixture
def sent(monkeypatch):
    """Turns the webhook on and records each request. Set sent.codes to choose the answers."""
    class Sent(list): codes = []
    requests = Sent()
    def fake_post(url, content, headers, timeout):
        requests.append((content, headers))
        code = requests.codes.pop(0) if requests.codes else 202
        if code is None: raise httpx.ConnectError("asleep")
        return httpx.Response(code, request=httpx.Request("POST", url))
    monkeypatch.setenv("HIREFLOW_WEBHOOK_URL", "https://hireflow.example/hook")
    monkeypatch.setenv("WEBHOOK_SECRET", "secret")
    monkeypatch.setattr(webhook.httpx, "post", fake_post)
    monkeypatch.setattr(webhook.time, "sleep", lambda s: None)
    monkeypatch.setattr(webhook, "get_conn", lambda: FakeConn([{"key": f"a:{i}", "posted_at": SINCE} for i in range(60)]))
    return requests

def test_jobs_are_signed_and_sent_in_batches(sent):
    webhook.send_new_jobs(SINCE)
    assert [len(json.loads(body)["jobs"]) for body, _ in sent] == [50, 10]
    for body, headers in sent:
        assert headers["X-Signature"] == hmac.new(b"secret", body, hashlib.sha256).hexdigest()

@pytest.mark.parametrize("name", ["HIREFLOW_WEBHOOK_URL", "WEBHOOK_SECRET"])
def test_nothing_is_sent_without_both_settings(sent, monkeypatch, name):
    monkeypatch.setenv(name, "")
    webhook.send_new_jobs(SINCE)
    assert sent == []

def test_first_run_sends_nothing(sent):
    webhook.send_new_jobs(None)
    assert sent == []

def test_a_sleeping_server_is_tried_again(sent):
    sent.codes = [None, 503]
    webhook.send_new_jobs(SINCE)
    assert len(sent) == 4  # three tries for the first batch, one for the second

def test_a_refused_request_does_not_stop_the_pipeline(sent, caplog):
    sent.codes = [401]
    webhook.send_new_jobs(SINCE)
    assert len(sent) == 1
    assert "Webhook stopped after 0 jobs" in caplog.text and "hireflow.example" not in caplog.text
