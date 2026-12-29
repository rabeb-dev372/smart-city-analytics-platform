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
    sql = """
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
        LEFT JOIN public.zone z_dep ON z_dep.id_zone = t.id_zone_depart
        LEFT JOIN public.zone z_arr ON z_arr.id_zone = t.id_zone_arrivee
        WHERE t.economie_co2 IS NOT NULL
          AND (
              NOT %(filtre_autonome)s
              OR LOWER(COALESCE(v.type_v, '')) LIKE '%%autonome%%'
              OR LOWER(COALESCE(v.energie, '')) LIKE '%%autonome%%'
          )
        ORDER BY t.economie_co2 DESC, t.date_depart DESC, t.heure_depart DESC
        LIMIT %(limite)s;
    """
    try:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(
                sql, {"filtre_autonome": filtre_autonome, "limite": limite}
            )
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


@router.get("/vehicules")
def list_vehicules_positions(
    autonome_seulement: bool = Query(default=False),
    conn: psycopg.Connection = Depends(get_conn),
):
    """Flotte municipale avec dernière position GPS (public.vehicule + public.position + public.trajet)."""
    sql = """
        WITH derniere_pos AS (
            SELECT DISTINCT ON (p.imm)
                p.imm,
                p.date_pos,
                p.heure_pos,
                p.lat,
                p.lng,
                p.vitesse
            FROM public.position p
            ORDER BY p.imm, p.date_pos DESC, p.heure_pos DESC, p.id_pos DESC
        ),
        stats_trajets AS (
            SELECT
                t.imm,
                COUNT(*) AS nb_trajets,
                COALESCE(SUM(t.duree_min), 0) AS duree_totale_min,
                ROUND(COALESCE(SUM(t.economie_co2), 0)::NUMERIC, 2) AS economie_co2_totale
            FROM public.trajet t
            GROUP BY t.imm
        )
        SELECT
            v.imm,
            v.type_v,
            v.energie,
            (
                LOWER(COALESCE(v.type_v, '')) LIKE '%%autonome%%'
                OR LOWER(COALESCE(v.energie, '')) LIKE '%%autonome%%'
            ) AS est_autonome,
            dp.date_pos,
            dp.heure_pos,
            dp.lat,
            dp.lng,
            dp.vitesse,
            COALESCE(st.nb_trajets, 0) AS nb_trajets,
            COALESCE(st.duree_totale_min, 0) AS duree_totale_min,
            COALESCE(st.economie_co2_totale, 0) AS economie_co2_totale
        FROM public.vehicule v
        LEFT JOIN derniere_pos dp ON dp.imm = v.imm
        LEFT JOIN stats_trajets st ON st.imm = v.imm
        WHERE (
            NOT %(autonome_seulement)s
            OR LOWER(COALESCE(v.type_v, '')) LIKE '%%autonome%%'
            OR LOWER(COALESCE(v.energie, '')) LIKE '%%autonome%%'
        )
        ORDER BY est_autonome DESC, v.imm ASC;
    """
    try:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(sql, {"autonome_seulement": autonome_seulement})
            rows = cur.fetchall()
    except psycopg.Error as exc:
        raise HTTPException(
            status_code=500,
            detail="Erreur SQL lors de la lecture des véhicules et positions",
        ) from exc

    return {"count": len(rows), "items": rows}
