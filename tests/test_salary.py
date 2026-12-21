from ingest.salary import parse_salary

def test_k_range_annual():
    assert parse_salary("$60k - $80k per year")[:4] == (60000, 80000, "USD", "annual")

def test_monthly_eur():
    assert parse_salary("€4,000 / month")[2:4] == ("EUR", "monthly")

def test_inferred_hourly():
    r = parse_salary("25-35 USD")
    assert r[3] == "hourly" and r[4] is True

def test_none():
    assert parse_salary("Competitive") is None