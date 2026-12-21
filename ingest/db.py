import os, psycopg2
from dotenv import load_dotenv

load_dotenv()
def database_url():
    """The direct address if there is one. Neon's DATABASE_URL goes through a connection
    pooler, which is right for the API but not for migrations, dbt and bulk loads."""
    return os.getenv("DATABASE_URL_UNPOOLED") or os.environ["DATABASE_URL"]

def get_conn():
    return psycopg2.connect(database_url(), connect_timeout=10)
