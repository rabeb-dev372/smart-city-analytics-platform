from fastapi import APIRouter, Depends, HTTPException, Query
import psycopg
from psycopg.rows import dict_row
from app.db import get_conn

router = APIRouter(prefix="/citoyens", tags=["citoyens"])


@router.get("/engagement-carbone")
def citoyens_plus_engages(
    limite: int = Query(default=10, ge=1, le=100),
    conn: psycopg.Connection = Depends(get_conn),
):
    sql = """
        WITH mobilite_score AS (
            SELECT
                pr.id_cit,
                COUNT(DISTINCT pr.id_moyen) AS nb_moyens_mobilite,
                STRING_AGG(DISTINCT pr.id_moyen, ', ' ORDER BY pr.id_moyen) AS moyens_preferes,
                LEAST(
                    COALESCE(SUM(
                        CASE LOWER(pr.id_moyen)
                            WHEN 'velo' THEN 15
                            WHEN 'marche' THEN 15
                            WHEN 'transport_commun' THEN 10
                            WHEN 'bus' THEN 10
                            WHEN 'electrique' THEN 10
                            WHEN 'hybride' THEN 5
                            ELSE 0
                        END
                    ), 0),
                    30
                ) AS bonus_mobilite
            FROM (
                SELECT DISTINCT id_cit, id_moyen
                FROM public.prefere
            ) pr
            GROUP BY pr.id_cit
        ),
        consultations_score AS (
            SELECT
                p.id_cit,
                COUNT(DISTINCT p.id_cons) AS nb_consultations
            FROM public.participer p
            GROUP BY p.id_cit
        ),
        stats_consultations AS (
            SELECT COUNT(*)::numeric AS total_consultations
            FROM public.consultation
        )
        SELECT
            c.id_cit,
            c.nom,
            z.nom_zone,
            c.score AS score_ecologique,
            COALESCE(cs.nb_consultations, 0) AS nb_consultations,
            COALESCE(ms.nb_moyens_mobilite, 0) AS nb_moyens_mobilite,
            ms.moyens_preferes,
            ROUND(
                (
                    100.0 * (
                        0.50 * (COALESCE(c.score, 0)::numeric / 100.0)
                                                + 0.30 * COALESCE(
                            LEAST(
                                COALESCE(cs.nb_consultations, 0)::numeric
                                / NULLIF(sc.total_consultations, 0),
                                1.0
                            ),
                            0.0
                        )

                        + 0.20 * (
                            LEAST(GREATEST(COALESCE(ms.bonus_mobilite, 0), 0), 30)::numeric / 30.0
                        )
                    )
                )::numeric,
                2
            ) AS indice_engagement
        FROM public.citoyen c
        LEFT JOIN public.zone z ON z.id_zone = c.id_zone
        LEFT JOIN consultations_score cs ON cs.id_cit = c.id_cit
        LEFT JOIN mobilite_score ms ON ms.id_cit = c.id_cit
        CROSS JOIN stats_consultations sc
        ORDER BY indice_engagement DESC, c.score DESC, nb_consultations DESC, c.nom ASC
        LIMIT %(limite)s;
    """
    try:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(sql, {"limite": limite})
            rows = cur.fetchall()
    except psycopg.Error as exc:
        raise HTTPException(
            status_code=500,
            detail="Erreur SQL lors du calcul de l'engagement carbone",
        ) from exc

    return {
        "methode": "indice_composite_profil_engage",
        "count": len(rows),
        "items": rows,
    }
