from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query
import psycopg
from psycopg.rows import dict_row
from app.config import settings
from app.db import get_conn

router = APIRouter(prefix="/zones", tags=["zones"])


@router.get("")
def list_zones(conn: psycopg.Connection = Depends(get_conn)):
    sql = """
        SELECT
            z.id_zone,
            z.nom_zone,
            COUNT(c.uuid_capteur) FILTER (WHERE c.statut <> 'retire') AS nb_capteurs,
            ROUND(AVG(c.lat)::NUMERIC, 6) AS lat,
            ROUND(AVG(c.lng)::NUMERIC, 6) AS lng
        FROM public.zone z
        LEFT JOIN public.capteur c ON c.id_zone = z.id_zone
        GROUP BY z.id_zone, z.nom_zone
        ORDER BY z.nom_zone;
    """
    try:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(sql)
            rows = cur.fetchall()
    except psycopg.Error as exc:
        raise HTTPException(status_code=500, detail="Erreur SQL lors de la lecture des zones") from exc
    return {"count": len(rows), "items": rows}


@router.get("/disponibilite")
def disponibilite_capteurs_par_zone(
    fraicheur_heures: int = Query(default=24, ge=1, le=8760),
    conn: psycopg.Connection = Depends(get_conn),
):
    sql = """
        WITH derniere_mesure AS (
            SELECT
                m.uuid_capteur,
                MAX((m.date_mesure + m.heure_mesure)::timestamp AT TIME ZONE %(tz)s) AS derniere_obs
            FROM public.mesure m
            GROUP BY m.uuid_capteur
        ),
        intervention_bloquante AS (
            SELECT DISTINCT i.uuid_capteur
            FROM public.intervention i
            WHERE LOWER(i.nature) IN ('corrective', 'curative')
              AND (i.statut <> 'validee' OR i.validee_le IS NULL)
              AND i.statut <> 'annulee'
        )
        SELECT
            z.id_zone,
            z.nom_zone,
            COUNT(c.uuid_capteur) AS total_capteurs,
            COUNT(c.uuid_capteur) FILTER (WHERE c.statut <> 'retire') AS total_parc_actif,
            COUNT(c.uuid_capteur) FILTER (
                WHERE c.statut = 'actif'
                  AND ib.uuid_capteur IS NULL
                  AND dm.derniere_obs >= (NOW() - make_interval(hours => %(fraicheur_heures)s))
            ) AS capteurs_actifs,
            COUNT(c.uuid_capteur) FILTER (
                WHERE c.statut = 'maintenance'
            ) AS capteurs_maintenance,
            COUNT(c.uuid_capteur) FILTER (
                WHERE c.statut = 'hors_ligne'
            ) AS capteurs_hors_ligne,
            COUNT(c.uuid_capteur) FILTER (
                WHERE c.statut = 'retire'
            ) AS capteurs_retires,
            COALESCE(
                ROUND(
                    (
                        100.0 * COUNT(c.uuid_capteur) FILTER (
                            WHERE c.statut = 'actif'
                              AND ib.uuid_capteur IS NULL
                              AND dm.derniere_obs >= (NOW() - make_interval(hours => %(fraicheur_heures)s))
                        ) / NULLIF(COUNT(c.uuid_capteur) FILTER (WHERE c.statut <> 'retire'), 0)
                    )::NUMERIC,
                    2
                ),
                0.00
            )::NUMERIC(5, 2) AS taux_disponibilite_pct
        FROM public.zone z
        LEFT JOIN public.capteur c ON c.id_zone = z.id_zone
        LEFT JOIN intervention_bloquante ib ON ib.uuid_capteur = c.uuid_capteur
        LEFT JOIN derniere_mesure dm ON dm.uuid_capteur = c.uuid_capteur
        GROUP BY z.id_zone, z.nom_zone
        ORDER BY taux_disponibilite_pct DESC, z.nom_zone ASC;
    """
    try:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(sql, {"fraicheur_heures": fraicheur_heures, "tz": settings.app_timezone})
            rows = cur.fetchall()
    except psycopg.Error as exc:
        raise HTTPException(status_code=500, detail="Erreur SQL Q2") from exc
    return {
        "fraicheur_heures": fraicheur_heures,
        "count": len(rows),
        "items": rows,
    }


@router.get("/pollution")
def zones_plus_polluees(
    heures: int = Query(default=24, ge=1, le=8760),
    limite: int = Query(default=20, ge=1, le=50),
    unite: str | None = Query(default=None, description="Optionnel, ex. µg/m3"),
    conn: psycopg.Connection = Depends(get_conn),
):
    sql = """
        WITH intervention_bloquante AS (
            SELECT DISTINCT i.uuid_capteur
            FROM public.intervention i
            WHERE LOWER(i.nature) IN ('corrective', 'curative')
              AND (i.statut <> 'validee' OR i.validee_le IS NULL)
              AND i.statut <> 'annulee'
        ),
        mesures_filtrees AS (
            SELECT
                z.id_zone,
                z.nom_zone,
                c.uuid_capteur,
                c.statut AS statut_capteur,
                c.lat,
                c.lng,
                m.valeur,
                m.unite,
                (ib.uuid_capteur IS NOT NULL) AS has_inv_bloquante
            FROM public.zone z
            JOIN public.capteur c
              ON c.id_zone = z.id_zone
             AND c.type_cap = 'qualite_air'
            JOIN public.mesure m
              ON m.uuid_capteur = c.uuid_capteur
            LEFT JOIN intervention_bloquante ib
              ON ib.uuid_capteur = c.uuid_capteur
            WHERE ((m.date_mesure + m.heure_mesure)::timestamp AT TIME ZONE %(tz)s)
                  >= (NOW() - make_interval(hours => %(heures)s))
              AND (%(unite)s::text IS NULL OR m.unite = %(unite)s::text)
        )
        SELECT
            id_zone,
            nom_zone,
            unite,
            ROUND(AVG(valeur)::NUMERIC, 2) AS moyenne_pollution,
            ROUND(MIN(valeur)::NUMERIC, 2) AS min_pollution,
            ROUND(MAX(valeur)::NUMERIC, 2) AS pic_pollution,
            COUNT(*) AS nb_mesures,
            COUNT(DISTINCT uuid_capteur) AS nb_capteurs,
            ROUND(AVG(lat)::NUMERIC, 6) AS lat,
            ROUND(AVG(lng)::NUMERIC, 6) AS lng,
            BOOL_OR(statut_capteur <> 'actif' OR has_inv_bloquante) AS alerte_qualite_donnee,
            CASE
                WHEN AVG(valeur) <= 15 THEN 'Bon'
                WHEN AVG(valeur) <= 25 THEN 'Modéré'
                WHEN AVG(valeur) <= 35 THEN 'Dégradé'
                ELSE 'Alerte'
            END AS niveau_qualite
        FROM mesures_filtrees
        GROUP BY id_zone, nom_zone, unite
        ORDER BY moyenne_pollution DESC, pic_pollution DESC, nom_zone ASC
        LIMIT %(limite)s;
    """
    try:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(
                sql,
                {
                    "heures": heures,
                    "limite": limite,
                    "unite": unite,
                    "tz": settings.app_timezone,
                },
            )
            rows = cur.fetchall()
    except psycopg.Error as exc:
        raise HTTPException(
            status_code=500,
            detail="Erreur SQL lors du calcul de la pollution",
        ) from exc

    return {
        "heures": heures,
        "unite": unite,
        "count": len(rows),
        "items": rows,
    }


@router.get("/{id_zone}")
def get_zone(id_zone: UUID, conn: psycopg.Connection = Depends(get_conn)):
    sql = """
        SELECT id_zone, nom_zone
        FROM public.zone
        WHERE id_zone = %(id_zone)s;
    """
    try:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(sql, {"id_zone": id_zone})
            row = cur.fetchone()
    except psycopg.Error as exc:
        raise HTTPException(status_code=500, detail="Erreur SQL lors de la lecture de la zone") from exc

    if row is None:
        raise HTTPException(status_code=404, detail="Zone introuvable")
    return row
