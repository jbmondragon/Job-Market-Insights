from ingest.db import get_conn

conn = get_conn()
try:
    with conn.cursor() as cur:
        cur.execute("select version()")
        print(cur.fetchone()[0])
finally:
    conn.close()
