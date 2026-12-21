import re

CUR = {"$": "USD", "usd": "USD", "€": "EUR", "eur": "EUR", "£": "GBP", "gbp": "GBP",
       "₱": "PHP", "php": "PHP", "cad": "CAD", "aud": "AUD"}

PERIOD = [(r"\b(hour|hr|hourly)\b", "hourly"), (r"\b(week|weekly|wk)\b", "weekly"),
          (r"\b(month|monthly|mo)\b", "monthly"), (r"\b(year|yearly|yr|annual|annum|pa)\b", "annual")]

NUM = re.compile(r"(\d[\d,]*(?:\.\d+)?)\s*(k)?", re.I)

def parse_salary(text):
    """Returns (min, max, currency, period, period_inferred) or None."""
    if not text:
        return None
    t = text.lower()
    currency = next((v for k, v in CUR.items() if k in t), None)
    nums = [float(n.replace(",", "")) * (1000 if k else 1) for n, k in NUM.findall(t)]
    nums = [n for n in nums if n >= 1]
    if not nums:
        return None
    lo, hi = min(nums[:2]), max(nums[:2])
    period = next((p for pat, p in PERIOD if re.search(pat, t)), None)
    inferred = period is None
    if inferred:  # guess from the size of the number
        period = "hourly" if hi <= 500 else "monthly" if hi <= 20000 else "annual"
    return lo, hi, currency or "USD", period, inferred