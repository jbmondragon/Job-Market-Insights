from datetime import datetime, timedelta
from ingest.skills import extract_dict
from ingest.dedupe import find_duplicates, norm_title

def test_skill_word_boundaries():
    s = extract_dict("We need C# and Power BI. Excellent communication. Go team!")
    assert {"c#", "power bi"} <= s
    assert "excel" not in s and "go" not in s

def test_title_normalization():
    assert norm_title("Data Analyst (Remote) m/w/d") == "data analyst"

def test_dedupe_groups_same_job():
    t = datetime(2027, 1, 6)
    jobs = [
        {"job_key": "a:1", "company": "Acme Inc.", "title": "Data Analyst", "first_seen_at": t},
        {"job_key": "b:9", "company": "ACME", "title": "Data Analyst - Remote", "first_seen_at": t + timedelta(days=1)},
        {"job_key": "c:5", "company": "Acme", "title": "Backend Engineer", "first_seen_at": t},
    ]
    r = find_duplicates(jobs)
    assert r["b:9"][0] == "a:1" and r["c:5"][0] == "c:5"