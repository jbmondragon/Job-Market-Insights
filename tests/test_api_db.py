import os

import psycopg2
import pytest

pytest.importorskip("fastapi")
from fastapi.testclient import TestClient
from api import main


pytestmark = pytest.mark.skipif(
    os.getenv("TEST_WITH_DB") != "1",
    reason="set TEST_WITH_DB=1 to run database integration tests",
)


@pytest.fixture
def client():
    main.limiter.reset()
    for fn in (main._trending, main._rising, main._salaries, main._pairs,
               main._jobs, main._filters, main._summary, main._quality, main._fit):
        fn.cache.clear()
    with TestClient(main.app) as test_client:
        yield test_client
    main.limiter.reset()


def test_health(client):
    assert client.get("/health").json() == {"ok": True}


def test_trending_has_data(client):
    response = client.get("/skills/trending")
    assert response.status_code == 200
    assert response.json()


def test_jobs_page_limits_and_validation(client):
    assert client.get("/jobs?page_size=500").status_code == 422
    response = client.get("/jobs?page_size=50")
    assert response.status_code == 200
    assert len(response.json()["items"]) <= 50


def test_every_job_has_source_and_url(client):
    response = client.get("/jobs?page_size=50")
    assert response.status_code == 200
    for job in response.json()["items"]:
        assert job["source"]
        assert job["job_url"]


def test_jobs_pages_do_not_overlap(client):
    first = client.get("/jobs?page=1&page_size=20").json()["items"]
    second = client.get("/jobs?page=2&page_size=20").json()["items"]
    first_keys = {job["job_key"] for job in first}
    assert first_keys.isdisjoint(job["job_key"] for job in second)


def test_meta_filters_lists_every_role_family(client):
    response = client.get("/meta/filters")
    assert response.status_code == 200
    assert set(response.json()["roles"]) == {
        "ai automation",
        "data analyst",
        "other",
        "virtual assistant",
        "web developer",
    }


def test_fit_matches_a_count_in_python(client):
    """Counts the matches again in plain Python, from the same table."""
    jobs = {}
    for row in main.fetch("select job_key, skill from marts.int_job_skills"):
        jobs.setdefault(row["job_key"], set()).add(row["skill"])
    def matched(mine):
        return sum(len(needed & mine) >= 0.6 * len(needed) for needed in jobs.values())

    mine = {"sql", "python"}
    body = client.post("/fit", json={"skills": sorted(mine)}).json()
    assert (body["jobs"], body["matched"]) == (len(jobs), matched(mine))
    gains = {skill: matched(mine | {skill}) - matched(mine)
             for skill in set().union(*jobs.values()) - mine}
    assert [s["extra_jobs"] for s in body["learn"]] == sorted(
        (g for g in gains.values() if g), reverse=True)[:3]
    assert all(gains[s["skill"]] == s["extra_jobs"] for s in body["learn"])


def test_user_skills_are_private():
    """Row-level security: the website's role only sees and changes the current user's rows."""
    ana, ben = "00000000-0000-0000-0000-00000000000a", "00000000-0000-0000-0000-00000000000b"
    conn = psycopg2.connect(os.environ["DATABASE_URL"])
    try:
        with conn.cursor() as cur:
            cur.execute("set role web_app")
            def act_as(user):
                cur.execute("select set_config('app.user_id', %s, true)", (user,))
            def skills():
                cur.execute("select skill from public.user_skills")
                return [row[0] for row in cur.fetchall()]
            act_as(ana)
            cur.execute("insert into public.user_skills values (%s, 'sql')", (ana,))
            assert skills() == ["sql"]
            act_as(ben)
            assert skills() == []
            cur.execute("delete from public.user_skills")
            assert cur.rowcount == 0
            act_as("")
            assert skills() == []
            act_as(ben)
            with pytest.raises(psycopg2.errors.InsufficientPrivilege):
                cur.execute("insert into public.user_skills values (%s, 'sql')", (ana,))
    finally:
        conn.rollback()
        conn.close()
