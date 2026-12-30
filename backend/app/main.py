from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
import psycopg
from app.config import settings
from app.db import open_pool, close_pool, get_conn
from app.routers import zones
from app.routers import citoyens
from app.routers import interventions   
from app.routers import trajets
from app.routers import capteurs
from app.routers import mesures

@asynccontextmanager
async def lifespan(_: FastAPI):
    open_pool()
    try:
        yield
    finally:
        close_pool()


app = FastAPI(title="Neo-Sousse 2030 API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health(conn: psycopg.Connection = Depends(get_conn)):
    with conn.cursor() as cur:
        cur.execute("SELECT 1 AS ok, current_database() AS db")
        row = cur.fetchone()
    return {
        "status": "ok",
        "database": row[1] if row and len(row) > 1 else None,
        "timezone": settings.app_timezone,
    }


app.include_router(zones.router)
app.include_router(citoyens.router)
app.include_router(interventions.router)
app.include_router(trajets.router)
app.include_router(mesures.router)
app.include_router(mesures.ws_router)
app.include_router(capteurs.router)
