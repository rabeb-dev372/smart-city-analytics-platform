from collections.abc import Generator
import psycopg
from psycopg_pool import ConnectionPool, PoolTimeout
from fastapi import HTTPException

from app.config import settings
from zoneinfo import ZoneInfo
from psycopg import sql


def _configure_conn(conn: psycopg.Connection) -> None:
    tz = settings.app_timezone
    ZoneInfo(tz)  # lève si le fuseau est invalide
    with conn.cursor() as cur:
        cur.execute(sql.SQL("SET TIME ZONE {}").format(sql.Literal(tz)))
    conn.commit()    


pool = ConnectionPool(
    conninfo=settings.database_url,
    min_size=settings.db_pool_min_size,
    max_size=settings.db_pool_max_size,
    timeout=settings.db_pool_timeout,
    configure=_configure_conn,
    open=False,
)


def open_pool() -> None:
    if pool.closed:
        pool.open(wait=True, timeout=settings.db_pool_timeout)


def close_pool() -> None:
    if not pool.closed:
        pool.close()


def get_conn() -> Generator[psycopg.Connection, None, None]:
    try:
        with pool.connection() as conn:
            yield conn
    except (PoolTimeout, psycopg.OperationalError) as exc:
        raise HTTPException(
            status_code=503,
            detail="Base de données temporairement indisponible",
        ) from exc
