from fastapi import APIRouter, Depends, HTTPException, Query
import psycopg
from psycopg.rows import dict_row
from app.db import get_conn

router = APIRouter(prefix="/interventions", tags=["interventions"])


@router.get("/predictives/mois")
def interventions_predictives_mois(
    inclure_en_cours: bool = Query(default=False),
    conn: psycopg.Connection = Depends(get_conn),
):
    statuts = ("validee", "en_cours") if inclure_en_cours else ("validee",)
    sql = """
        SELECT
            TO_CHAR(DATE_TRUNC('month', (NOW() AT TIME ZONE 'Africa/Tunis')::date), 'YYYY-MM') AS mois,
            COUNT(DISTINCT i.id_inv)                               AS nb_interventions,
            COALESCE(SUM(i.impact_co2), 0)::NUMERIC(12, 4)         AS economie_co2_totale,
            COALESCE(AVG(i.impact_co2), 0)::NUMERIC(12, 4)         AS economie_co2_moyenne,
            COALESCE(SUM(i.cout), 0)::NUMERIC(12, 2)               AS cout_total,
            COALESCE(SUM(i.duree_min), 0)                          AS duree_totale_min,
            COUNT(DISTINCT i.id_inv) FILTER (WHERE i.validation_ia) AS nb_validation_ia
        FROM public.intervention i
        WHERE i.nature = 'predictive'
          AND i.statut = ANY(%(statuts)s)
          AND DATE_TRUNC('month', i.date_inv) = DATE_TRUNC('month', (NOW() AT TIME ZONE 'Africa/Tunis')::date);
    """
    try:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(sql, {"statuts": list(statuts)})
            row = cur.fetchone()
    except psycopg.Error as exc:
        raise HTTPException(
            status_code=500,
            detail="Erreur SQL lors du calcul des interventions prédictives",
        ) from exc

    return {
        "inclure_en_cours": inclure_en_cours,
        "summary": row,
    }
