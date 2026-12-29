from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
import psycopg
from psycopg.rows import dict_row

from app.config import settings
from app.db import get_conn

router = APIRouter(prefix="/capteurs", tags=["mesures"])


@router.get("/mesures")
def get_capteurs_mesures(
    type_cap: str = Query(default="qualite_air"),
    heures: int = Query(default=24, ge=1, le=720),
    id_zone: Optional[UUID] = Query(default=None),
    conn: psycopg.Connection = Depends(get_conn),
):
    """Séries temporelles horaires agrégées depuis public.mesure et public.capteur."""
    sql = """
        SELECT
            DATE_TRUNC('hour', (m.date_mesure + m.heure_mesure)::timestamp) AS horodatage,
            m.unite,
            ROUND(AVG(m.valeur)::NUMERIC, 2) AS moyenne,
            ROUND(MIN(m.valeur)::NUMERIC, 2) AS minimum,
            ROUND(MAX(m.valeur)::NUMERIC, 2) AS maximum,
            COUNT(m.id_mesure) AS nb_mesures
        FROM public.mesure m
        JOIN public.capteur c ON c.uuid_capteur = m.uuid_capteur
        WHERE LOWER(c.type_cap) = LOWER(%(type_cap)s)
          AND (%(id_zone)s::uuid IS NULL OR c.id_zone = %(id_zone)s::uuid)
          AND ((m.date_mesure + m.heure_mesure)::timestamp AT TIME ZONE %(tz)s)
              >= (NOW() - make_interval(hours => %(heures)s))
        GROUP BY horodatage, m.unite
        ORDER BY horodatage ASC;
    """
    try:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(
                sql,
                {
                    "type_cap": type_cap,
                    "heures": heures,
                    "id_zone": id_zone,
                    "tz": settings.app_timezone,
                },
            )
            rows = cur.fetchall()
    except psycopg.Error as exc:
        raise HTTPException(
            status_code=500,
            detail="Erreur SQL lors de la lecture des séries temporelles",
        ) from exc

    unite = rows[0]["unite"] if rows else ""
    return {
        "type_cap": type_cap,
        "heures": heures,
        "unite": unite,
        "count": len(rows),
        "items": rows,
    }
