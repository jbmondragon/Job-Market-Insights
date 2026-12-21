import logging, traceback
from ingest.sources import arbeitnow, himalayas, remotive
from ingest.db import get_conn
from ingest.errors import SkipRun

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
log = logging.getLogger("ingest")

SOURCES={
    "arbeitnow": arbeitnow.fetch,
    "himalayas": himalayas.fetch,
    "remotive": remotive.fetch,
} #for future use, sources

def run_source(name, fetch_fn):
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute("insert into raw.ingest_runs (source) values (%s) returning id", (name,))
            run_id = cur.fetchone()[0]
        conn.commit()
        try:
            fetched, upserted = fetch_fn(conn)
            with conn.cursor() as cur:
                cur.execute(
                    "update raw.ingest_runs set status='success', finished_at=now(), "
                    "rows_fetched=%s, rows_upserted=%s where id=%s",
                    (fetched, upserted, run_id),
                )
            log.info("%s: fetched=%s upserted=%s", name, fetched, upserted)
        except SkipRun as e:
            conn.rollback()
            with conn.cursor() as cur:
                cur.execute(
                    "update raw.ingest_runs set status='skipped', finished_at=now(), error=%s where id=%s",
                    (str(e), run_id),
                )
            log.info("%s skipped: %s", name, e)
        except Exception:
            conn.rollback()
            with conn.cursor() as cur:
                cur.execute(
                    "update raw.ingest_runs set status='failed', finished_at=now(), error=%s where id=%s",
                    (traceback.format_exc(), run_id),
                )
            log.exception("Error running source %s", name)
        conn.commit()
    finally:
        conn.close()


def main():
    if not SOURCES:
        log.warning("No sources defined. Nothing to run.")
    for name, fn in SOURCES.items():
        run_source(name, fn)


if __name__ == "__main__":
    main()