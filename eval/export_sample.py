import csv, pathlib
from ingest.db import get_conn

OUT = pathlib.Path(__file__).parent
SQL = """
select f.job_key, f.title, u.description_text,
       coalesce(string_agg(s.skill, '; ' order by s.skill), '') as predicted
from marts.fct_jobs f
join staging.int_jobs_unioned u using (job_key)
left join enriched.job_skills s using (job_key)
where f.is_canonical and u.description_text <> ''
group by 1, 2, 3
order by md5(f.job_key || 'day7')
limit 100
"""

def write(name, header, rows):
    # "x" refuses to overwrite, so a rerun cannot replace your sample
    with open(OUT / name, "x", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(header)
        w.writerows(rows)

existing = [n for n in ("to_label.csv", "predicted.csv") if (OUT / n).exists()]
if existing:
    raise SystemExit(f"Already exported: {', '.join(existing)} in {OUT}. Nothing was changed.\n"
                     "Next: fill in true_skills in to_label.csv and save it as eval/labels.csv.")

conn = get_conn()
try:
    with conn.cursor() as cur:
        cur.execute(SQL)
        rows = cur.fetchall()
finally:
    conn.close()

write("to_label.csv", ["job_key", "title", "description", "true_skills"],
      [(k, t, d, "") for k, t, d, _ in rows])
write("predicted.csv", ["job_key", "predicted"], [(k, p) for k, _, _, p in rows])
print(f"Exported {len(rows)} jobs")