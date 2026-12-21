import re
from collections import defaultdict
from rapidfuzz import fuzz

_SUFFIX = re.compile(r"\b(inc|llc|ltd|gmbh|corp|co|limited|plc)\b\.?", re.I)
_NOISE = re.compile(r"\(.*?\)|\b(remote|m/w/d|f/m/d|hybrid)\b", re.I)

def norm_company(s): return re.sub(r"[^a-z0-9 ]", "", _SUFFIX.sub("", (s or "").lower())).strip()
def norm_title(s):   return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]", " ", _NOISE.sub("", (s or "").lower()))).strip()

def find_duplicates(jobs, threshold=90, days=14):
    """jobs: list of dicts with job_key, company, title, first_seen_at (datetime)."""
    groups = defaultdict(list)
    for j in jobs:
        groups[norm_company(j["company"])].append(j)
    result = {}
    for block in groups.values():
        block.sort(key=lambda j: j["first_seen_at"])
        canon = []
        for j in block:
            t = norm_title(j["title"])
            match = next((c for c in canon
                          if fuzz.token_sort_ratio(t, norm_title(c["title"])) >= threshold
                          and abs((j["first_seen_at"] - c["first_seen_at"]).days) <= days), None)
            if match:
                result[j["job_key"]] = (match["job_key"],
                                        fuzz.token_sort_ratio(t, norm_title(match["title"])))
            else:
                canon.append(j)
                result[j["job_key"]] = (j["job_key"], 100.0)
    return result