from fastapi import APIRouter, Depends, HTTPException, Query
import psycopg
from psycopg.rows import dict_row
from app.config import settings
from app.db import get_conn

router = APIRouter(prefix="/interventions", tags=["interventions"])


@router.get("")
def lister_interventions(
    nature: str | None = Query(default=None),
    statut: str | None = Query(default=None),
    limite: int = Query(default=50, ge=1, le=200),
    conn: psycopg.Connection = Depends(get_conn),
):
    """Liste détaillée des interventions avec techniciens intervenants et valideurs."""
    sql = """
        SELECT
            i.id_inv,
            i.uuid_capteur,
            c.type_cap,
            z.nom_zone,
            i.date_inv,
            i.heure_inv,
            i.nature,
            i.statut,
            i.duree_min,
            i.cout::NUMERIC(12, 2)       AS cout,
            i.impact_co2::NUMERIC(12, 4) AS impact_co2,
            i.validation_ia,
            i.validee_le,
            COALESCE(
                (SELECT STRING_AGG(t.prenom || ' ' || t.nom, ', ' ORDER BY t.nom)
                 FROM public.intervenir iv
                 JOIN public.technicien t ON t.id_tech = iv.id_tech
                 WHERE iv.id_inv = i.id_inv),
                ''
            ) AS intervenants,
            COALESCE(
                (SELECT STRING_AGG(t.prenom || ' ' || t.nom, ', ' ORDER BY t.nom)
                 FROM public.valider va
                 JOIN public.technicien t ON t.id_tech = va.id_tech
                 WHERE va.id_inv = i.id_inv),
                ''
            ) AS valideurs
        FROM public.intervention i
        JOIN public.capteur c ON c.uuid_capteur = i.uuid_capteur
        JOIN public.zone z    ON z.id_zone = c.id_zone
        WHERE (%(nature)s::text IS NULL OR i.nature = %(nature)s::text)
          AND (%(statut)s::text IS NULL OR i.statut = %(statut)s::text)
        ORDER BY i.date_inv DESC, i.heure_inv DESC
        LIMIT %(limite)s;
    """
    try:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(sql, {"nature": nature, "statut": statut, "limite": limite})
            rows = cur.fetchall()
    except psycopg.Error as exc:
        raise HTTPException(
            status_code=500,
            detail="Erreur SQL lors de la lecture des interventions",
        ) from exc

    return {"count": len(rows), "items": rows}


@router.get("/predictives/mois")
def interventions_predictives_mois(
    inclure_en_cours: bool = Query(default=False),
    conn: psycopg.Connection = Depends(get_conn),
):
    statuts = ("validee", "en_cours") if inclure_en_cours else ("validee",)
    sql = """
        SELECT
            TO_CHAR(DATE_TRUNC('month', (NOW() AT TIME ZONE %(tz)s)::date), 'YYYY-MM') AS mois,
            COUNT(DISTINCT i.id_inv)                               AS nb_interventions,
            COALESCE(SUM(i.impact_co2), 0)::NUMERIC(12, 4)         AS economie_co2_totale,
            COALESCE(AVG(i.impact_co2), 0)::NUMERIC(12, 4)         AS economie_co2_moyenne,
            COALESCE(SUM(i.cout), 0)::NUMERIC(12, 2)               AS cout_total,
            COALESCE(SUM(i.duree_min), 0)                          AS duree_totale_min,
            COUNT(DISTINCT i.id_inv) FILTER (WHERE i.validation_ia) AS nb_validation_ia
        FROM public.intervention i
        WHERE i.nature = 'predictive'
          AND i.statut = ANY(%(statuts)s)
          AND DATE_TRUNC('month', i.date_inv) = DATE_TRUNC('month', (NOW() AT TIME ZONE %(tz)s)::date);
    """
    try:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(sql, {"statuts": list(statuts), "tz": settings.app_timezone})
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
