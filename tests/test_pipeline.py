from ingest import run_all
from scripts import pipeline

def test_run_all_main_runs_every_source(monkeypatch):
    ran = []
    monkeypatch.setattr(run_all, "run_source", lambda name, fn: ran.append(name))
    run_all.main()
    assert ran == list(run_all.SOURCES)

def test_pipeline_runs_steps_in_order(monkeypatch):
    steps = []
    monkeypatch.setattr(pipeline.run_all, "main", lambda: steps.append("ingest"))
    monkeypatch.setattr(pipeline.enrich, "run", lambda: steps.append("enrich"))
    monkeypatch.setattr(pipeline, "dbt", lambda *args: steps.append(" ".join(args)))
    pipeline.main()
    assert steps == ["ingest", "seed", "run --select staging", "enrich", "build"]
