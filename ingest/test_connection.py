import os
import psycopg2
from dotenv import load_dotenv

load_dotenv()

database_url = os.getenv("DATABASE_URL")
if not database_url:
    raise RuntimeError("DATABASE_URL is not set. Add it to the project .env file.")

conn = psycopg2.connect(database_url, connect_timeout=10)
try:
    with conn.cursor() as cur:
        cur.execute("select version()")
        print(cur.fetchone()[0])
finally:
    conn.close()
