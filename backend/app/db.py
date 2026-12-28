from collections.abc import Generator
import psycopg
from psycopg_pool import ConnectionPool, PoolTimeout
from fastapi import HTTPException

from app.config import settings

pool = ConnectionPool(
    conninfo=settings.database_url,
    min_size=settings.db_pool_min_size,
    max_size=settings.db_pool_max_size,
    timeout=settings.db_pool_timeout,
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
