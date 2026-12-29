from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
import psycopg
from psycopg.rows import dict_row

from app.db import get_conn

router = APIRouter(prefix="/capteurs", tags=["capteurs"])


@router.get("")
def lister_capteurs(
    type_cap: Optional[str] = Query(default=None),
    statut: Optional[str] = Query(default=None),
    zone_id: Optional[str] = Query(default=None),
    limite: int = Query(default=100, ge=1, le=500),
    conn: psycopg.Connection = Depends(get_conn),
):
    clauses = []
    params: list[object] = []

    if type_cap:
        clauses.append("LOWER(c.type_cap) = LOWER(%s)")
        params.append(type_cap)
    if statut:
        clauses.append("LOWER(c.statut) = LOWER(%s)")
        params.append(statut)
    if zone_id:
        clauses.append("c.id_zone::text = %s")
        params.append(zone_id)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""

    sql = f"""
        SELECT
            c.id_cap AS id,
            c.id_cap,
            c.type_cap,
            c.statut,
            c.id_zone,
            z.nom_zone,
            z.lat,
            z.lng,
            m.valeur AS derniere_valeur,
            m.unite,
            m.horodatage AS derniere_mesure_at
        FROM capteurs c
        LEFT JOIN zones z ON z.id_zone = c.id_zone
        LEFT JOIN LATERAL (
            SELECT valeur, unite, horodatage
            FROM mesures
            WHERE id_cap = c.id_cap
            ORDER BY horodatage DESC
            LIMIT 1
        ) m ON TRUE
        {where_sql}
        ORDER BY c.id_cap
        LIMIT %s
    """
    params.append(limite)

    with conn.cursor(row_factory=dict_row) as cur:
        cur.execute(sql, params)
        rows = cur.fetchall()

    return {"items": rows, "count": len(rows)}


@router.get("/energie/resume")
def resume_energie(conn: psycopg.Connection = Depends(get_conn)):
    sql = """
        WITH cap_energie AS (
            SELECT id_cap
            FROM capteurs
            WHERE LOWER(type_cap) = 'energie'
        ),
        mesures_jour AS (
            SELECT
                m.id_cap,
                m.valeur,
                m.horodatage
            FROM mesures m
            JOIN cap_energie ce ON ce.id_cap = m.id_cap
            WHERE (m.horodatage AT TIME ZONE 'Africa/Tunis')::date =
                  (NOW() AT TIME ZONE 'Africa/Tunis')::date
        )
        SELECT
            (SELECT COUNT(*) FROM cap_energie) AS smart_meters_count,
            COALESCE(SUM(valeur), 0) AS total_kwh,
            COALESCE(MAX(valeur), 0) AS peak_kw
        FROM mesures_jour
    """
    with conn.cursor(row_factory=dict_row) as cur:
        cur.execute(sql)
        row = cur.fetchone() or {
            "smart_meters_count": 0,
            "total_kwh": 0,
            "peak_kw": 0,
        }
    return row


@router.get("/{id_cap}")
def detail_capteur(
    id_cap: str,
    conn: psycopg.Connection = Depends(get_conn),
):
    sql = """
        SELECT
            c.id_cap AS id,
            c.id_cap,
            c.type_cap,
            c.statut,
            c.id_zone,
            z.nom_zone,
            z.lat,
            z.lng
        FROM capteurs c
        LEFT JOIN zones z ON z.id_zone = c.id_zone
        WHERE c.id_cap::text = %s
    """
    with conn.cursor(row_factory=dict_row) as cur:
        cur.execute(sql, [id_cap])
        row = cur.fetchone()

    if not row:
        raise HTTPException(status_code=404, detail="Capteur introuvable")
    return row
