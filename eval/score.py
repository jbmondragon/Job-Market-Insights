import csv, pathlib
from collections import Counter
from ingest.skills import ALLOWED

DIR = pathlib.Path(__file__).parent

def load(name, col):
    with open(DIR / name, newline="", encoding="utf-8-sig") as f:
        return {r["job_key"]: r[col].strip().lower() for r in csv.DictReader(f)}

def to_set(text):
    return {s.strip() for s in text.split(";") if s.strip()} - {"none"}

def pct(a, b):
    return f"{a / b:.1%}" if b else "n/a"

if not (DIR / "labels.csv").exists():
    raise SystemExit("eval/labels.csv not found. Fill in true_skills in to_label.csv first, "
                     "then save it as eval/labels.csv.")

labels, predicted = load("labels.csv", "true_skills"), load("predicted.csv", "predicted")

blank = [k for k, v in labels.items() if not v]
unknown = {s for v in labels.values() for s in to_set(v)} - set(ALLOWED)
missing = labels.keys() - predicted.keys()
if blank or unknown or missing:
    raise SystemExit(f"Fix labels.csv first.\nBlank: {blank}\n"
                     f"Unknown skills: {unknown}\nNot in sample: {missing}")

tp, fp, fn = Counter(), Counter(), Counter()
for key, text in labels.items():
    true, pred = to_set(text), to_set(predicted[key])
    tp.update(true & pred)
    fp.update(pred - true)
    fn.update(true - pred)
    if true != pred:
        print(f"{key}  wrong={sorted(pred - true)}  missed={sorted(true - pred)}")

print(f"\n{'skill':<18}{'found':>6}{'wrong':>6}{'missed':>7}")
for s in sorted(set(tp) | set(fp) | set(fn)):
    print(f"{s:<18}{tp[s]:>6}{fp[s]:>6}{fn[s]:>7}")

T, P, N = tp.total(), fp.total(), fn.total()
print(f"\nJobs: {len(labels)}")
print(f"Precision: {pct(T, T + P)}  Recall: {pct(T, T + N)}  F1: {pct(2 * T, 2 * T + P + N)}")