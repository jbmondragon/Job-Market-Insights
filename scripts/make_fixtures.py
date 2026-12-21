"""Writes the invented jobs that CI uses. Run it again only to change them."""
import json
import random
from pathlib import Path


OUT = Path(__file__).resolve().parent.parent / "tests" / "fixtures"
SEED = 20260321
ROLES = [
    ("Data Analyst", "Python SQL Tableau"),
    ("Virtual Assistant", "Google Sheets Customer Support"),
    ("AI Automation Specialist", "n8n Zapier Python"),
    ("Web Developer", "React JavaScript Docker"),
    ("Operations Analyst", "SQL Excel AWS"),
]


def description(role, skills):
    if not skills:
        return "We are hiring a thoughtful team member. You will communicate with clients and complete assigned tasks."
    return f"{role} role using {skills}. Work remotely with a collaborative team."


def arbeitnow(rng):
    rows = []
    for i in range(20):
        role, skills = ROLES[i % len(ROLES)]
        if i == 19:
            skills = ""
        title = "Senior " + role if i % 4 == 0 else role
        company = "Northstar Labs" if i == 0 else f"Invented Company {i + 1}"
        rows.append({
            "slug": f"fixture-arbeitnow-{i + 1}",
            "title": title,
            "company_name": company,
            "location": "Remote" if i % 2 else "Berlin, Germany",
            "remote": i % 2 == 0,
            "description": description(title, skills),
            "url": f"https://www.example.com/arbeitnow/{i + 1}",
            "_days_ago": rng.randint(1, 90),
            "tags": [skills.split()[0].lower()] if skills else [],
            "job_types": ["full-time"],
        })
    return rows


def himalayas(rng):
    rows = []
    for i in range(20):
        role, skills = ROLES[i % len(ROLES)]
        if i == 19:
            skills = ""
        title = "Senior " + role if i % 4 == 1 or i == 0 else role
        company = "Northstar Labs" if i == 0 else f"Invented Company {i + 21}"
        with_salary = i != 19
        rows.append({
            "guid": f"fixture-himalayas-{i + 1}",
            "title": title,
            "companyName": company,
            "locationRestrictions": ["Worldwide"] if i % 2 else ["United States"],
            "_days_ago": rng.randint(1, 90),
            "expiryDateDays": rng.randint(30, 180),
            "description": description(title, skills),
            "applicationLink": f"https://www.example.com/himalayas/{i + 1}",
            "categories": [role],
            "employmentType": "Full Time",
            "minSalary": 90000 + i * 3000 if with_salary else None,
            "maxSalary": 125000 + i * 4000 if with_salary else None,
            "currency": "USD" if with_salary else None,
            "salaryPeriod": "year" if with_salary else None,
        })
    return rows


def remotive(rng):
    rows = []
    for i in range(20):
        role, skills = ROLES[i % len(ROLES)]
        if i == 19:
            skills = ""
        title = "Senior " + role if i % 4 == 2 else role
        company = "Northstar Labs" if i == 0 else f"Invented Company {i + 41}"
        with_salary = i != 19
        rows.append({
            "id": f"fixture-remotive-{i + 1}",
            "title": title,
            "company_name": company,
            "candidate_required_location": "Worldwide",
            "description": description(title, skills),
            "url": f"https://www.example.com/remotive/{i + 1}",
            "_days_ago": rng.randint(1, 90),
            "category": "Data" if i % 2 else "Software Development",
            "job_type": "full_time",
            "salary": f"${100000 + i * 5000} - ${150000 + i * 5000} per year" if with_salary else "",
        })
    return rows


def main():
    rng = random.Random(SEED)
    OUT.mkdir(parents=True, exist_ok=True)
    fixtures = {
        "arbeitnow": arbeitnow(rng),
        "himalayas": himalayas(rng),
        "remotive": remotive(rng),
    }
    for source, rows in fixtures.items():
        path = OUT / f"{source}.json"
        path.write_text(json.dumps(rows, indent=2) + "\n", encoding="utf-8")
        print(f"Wrote {path} ({len(rows)} jobs)")


if __name__ == "__main__":
    main()
