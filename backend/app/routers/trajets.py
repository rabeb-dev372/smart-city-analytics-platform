from fastapi import APIRouter, Depends, HTTPException, Query
import psycopg
from psycopg.rows import dict_row

from app.db import get_conn

router = APIRouter(prefix="/trajets", tags=["trajets"])


@router.get("/autonomes/top-co2")
def top_trajets_co2(
    limite: int = Query(default=10, ge=1, le=100),
    filtre_autonome: bool = Query(
        default=False,
        description="Passe à true uniquement si la base contient des véhicules marqués autonomes (type_v / energie).",
    ),
    conn: psycopg.Connection = Depends(get_conn),
):
    where_clauses = ["t.economie_co2 IS NOT NULL"]
    if filtre_autonome:
        where_clauses.append(
            "(LOWER(COALESCE(v.type_v, '')) LIKE '%%autonome%%' "
            "OR LOWER(COALESCE(v.energie, '')) LIKE '%%autonome%%')"
        )

    where_sql = " AND ".join(where_clauses)
    sql = f"""
        SELECT
            t.id_trajet,
            t.imm,
            v.type_v,
            v.energie,
            z_dep.nom_zone                                   AS zone_depart,
            z_arr.nom_zone                                   AS zone_arrivee,
            t.date_depart,
            t.heure_depart,
            t.duree_min,
            t.economie_co2::NUMERIC(12, 4)                   AS economie_co2,
            DENSE_RANK() OVER (ORDER BY t.economie_co2 DESC) AS rang_co2
        FROM public.trajet t
        JOIN public.vehicule v      ON v.imm = t.imm
        LEFT JOIN public.zone z_dep   ON z_dep.id_zone = t.id_zone_depart
        LEFT JOIN public.zone z_arr   ON z_arr.id_zone = t.id_zone_arrivee
        WHERE {where_sql}
        ORDER BY t.economie_co2 DESC, t.date_depart DESC, t.heure_depart DESC
        LIMIT %(limite)s;
    """
    try:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(sql, {"limite": limite})
            rows = cur.fetchall()
    except psycopg.Error as exc:
        raise HTTPException(
            status_code=500,
            detail="Erreur SQL lors du classement des trajets par réduction de CO2",
        ) from exc

    return {
        "filtre_autonome": filtre_autonome,
        "count": len(rows),
        "items": rows,
    }
