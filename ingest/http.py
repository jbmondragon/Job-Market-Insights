import time, logging, httpx

log = logging.getLogger("ingest.http")
client = httpx.Client(
    timeout=30,
    follow_redirects=True,
    headers={"User-Agent": "job-market-insights (github.com/YOUR-USERNAME/job-market-insights)"},
)

def _retry_after(resp, attempt):
    try:
        return float(resp.headers.get("Retry-After"))
    except (TypeError, ValueError):
        return 5 * 2 ** attempt  # 5s, 10s, 20s, 40s

def get_json(url, params=None, retries=4):
    for attempt in range(retries):
        try:
            r = client.get(url, params=params)
        except httpx.TransportError as e:
            log.warning("network error %s, retry %s", e, attempt + 1)
            time.sleep(5 * 2 ** attempt)
            continue
        if r.status_code == 429 or r.status_code >= 500:
            wait = _retry_after(r, attempt)
            log.warning("%s from %s, waiting %.0fs", r.status_code, url, wait)
            time.sleep(wait)
            continue
        r.raise_for_status()
        return r.json()
    raise RuntimeError(f"Gave up on {url} after {retries} attempts")