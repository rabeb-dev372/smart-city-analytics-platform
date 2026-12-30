from datetime import datetime, timezone
from typing import Optional
from uuid import UUID
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import APIRouter, Depends, HTTPException, Query
import psycopg
from psycopg.rows import dict_row

from app.config import settings
from app.db import get_conn

router = APIRouter(prefix="/capteurs", tags=["capteurs"])

STATUTS_HORS_SERVICE = {"hors_ligne", "hors_service", "maintenance", "en_maintenance"}


def _get_app_tz() -> ZoneInfo | timezone:
    try:
        return ZoneInfo(settings.app_timezone)
    except (ZoneInfoNotFoundError, AttributeError, TypeError):
        return timezone.utc


def _enrichir_capteur(row: dict, seuil_heures: int = 24) -> dict:
    """Calcule l'état effectif du capteur à partir de son statut SQL et de la fraîcheur."""
    statut_db = (row.get("statut") or "").strip().lower()
    derniere = row.get("derniere_mesure_at")

    if statut_db == "retire":
        row["etat_effectif"] = "retire"
        row["est_actif"] = False
        row["age_heures"] = None
        return row

    if statut_db in STATUTS_HORS_SERVICE:
        row["etat_effectif"] = "hors_service"
        row["est_actif"] = False
        row["age_heures"] = None
        return row

    if derniere is None:
        row["etat_effectif"] = "hors_service"
        row["est_actif"] = False
        row["age_heures"] = None
        return row

    if isinstance(derniere, str):
        derniere = datetime.fromisoformat(derniere)

    if derniere.tzinfo is None:
        derniere = derniere.replace(tzinfo=_get_app_tz())

    now_utc = datetime.now(timezone.utc)
    age_heures = round((now_utc - derniere.astimezone(timezone.utc)).total_seconds() / 3600, 2)

    if age_heures > seuil_heures:
        row["etat_effectif"] = "hors_service"
        row["est_actif"] = False
    else:
        row["etat_effectif"] = "actif"
        row["est_actif"] = True

    row["age_heures"] = age_heures
    return row


@router.get("")
def lister_capteurs(
    type_cap: Optional[str] = Query(default=None),
    statut: Optional[str] = Query(default=None),
    zone_id: Optional[UUID] = Query(default=None),
    inclure_retires: bool = Query(default=False),
    seuil_heures: int = Query(default=24, ge=1, le=8760),
    limite: int = Query(default=200, ge=1, le=500),
    conn: psycopg.Connection = Depends(get_conn),
):
    """Liste des capteurs depuis public.capteur avec coordonnées GPS réelles et dernière mesure."""
    sql = """
        SELECT
            c.uuid_capteur AS id,
            c.uuid_capteur,
            c.type_cap,
            c.statut,
            c.lat,
            c.lng,
            c.date_inst,
            c.id_zone,
            z.nom_zone,
            p.id_prop,
            p.nom AS proprietaire_nom,
            p.type_prop,
            m.valeur AS derniere_valeur,
            m.unite,
            m.date_mesure AS derniere_date,
            m.heure_mesure AS derniere_heure,
            CASE
                WHEN m.date_mesure IS NOT NULL AND m.heure_mesure IS NOT NULL
                THEN (m.date_mesure + m.heure_mesure)::timestamp AT TIME ZONE %(tz)s
            END AS derniere_mesure_at
        FROM public.capteur c
        JOIN public.zone z ON z.id_zone = c.id_zone
        JOIN public.proprietaire p ON p.id_prop = c.id_prop
        LEFT JOIN LATERAL (
            SELECT valeur, unite, date_mesure, heure_mesure
            FROM public.mesure
            WHERE uuid_capteur = c.uuid_capteur
            ORDER BY date_mesure DESC, heure_mesure DESC, id_mesure DESC
            LIMIT 1
        ) m ON TRUE
        WHERE (%(type_cap)s::text IS NULL OR LOWER(c.type_cap) = LOWER(%(type_cap)s::text))
          AND (%(statut)s::text IS NULL OR LOWER(c.statut) = LOWER(%(statut)s::text))
          AND (%(zone_id)s::uuid IS NULL OR c.id_zone = %(zone_id)s::uuid)
          AND (%(inclure_retires)s OR c.statut <> 'retire')
        ORDER BY z.nom_zone ASC, c.type_cap ASC, c.uuid_capteur ASC
        LIMIT %(limite)s;
    """
    try:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(
                sql,
                {
                    "type_cap": type_cap,
                    "statut": statut,
                    "zone_id": zone_id,
                    "inclure_retires": inclure_retires,
                    "limite": limite,
                    "tz": settings.app_timezone,
                },
            )
            rows = cur.fetchall()
    except psycopg.Error as exc:
        raise HTTPException(
            status_code=500, detail="Erreur SQL lors de la lecture des capteurs"
        ) from exc

    items = [_enrichir_capteur(dict(row), seuil_heures=seuil_heures) for row in rows]
    return {"count": len(items), "items": items}


@router.get("/energie/resume")
def resume_energie(
    heures: int = Query(default=24, ge=1, le=720),
    conn: psycopg.Connection = Depends(get_conn),
):
    """Synthèse consommation énergétique sur la fenêtre demandée (public.capteur + public.mesure)."""
    sql = """
        WITH cap_energie AS (
            SELECT uuid_capteur
            FROM public.capteur
            WHERE LOWER(type_cap) = 'energie'
              AND statut <> 'retire'
        ),
        mesures_recentes AS (
            SELECT
                m.uuid_capteur,
                m.valeur,
                m.unite
            FROM public.mesure m
            JOIN cap_energie ce ON ce.uuid_capteur = m.uuid_capteur
            WHERE ((m.date_mesure + m.heure_mesure)::timestamp AT TIME ZONE %(tz)s)
                  >= (NOW() - make_interval(hours => %(heures)s))
        )
        SELECT
            (SELECT COUNT(*) FROM cap_energie) AS smart_meters_count,
            ROUND(COALESCE(SUM(valeur), 0)::NUMERIC, 2) AS total_kwh,
            ROUND(COALESCE(MAX(valeur), 0)::NUMERIC, 2) AS peak_kw,
            COALESCE(MIN(unite), 'kWh') AS unite,
            COUNT(*) AS nb_mesures
        FROM mesures_recentes;
    """
    try:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(sql, {"heures": heures, "tz": settings.app_timezone})
            row = cur.fetchone()
    except psycopg.Error as exc:
        raise HTTPException(
            status_code=500, detail="Erreur SQL lors du calcul énergétique"
        ) from exc

    return row or {
        "smart_meters_count": 0,
        "total_kwh": 0,
        "peak_kw": 0,
        "unite": "kWh",
        "nb_mesures": 0,
    }


@router.get("/{id_cap}")
def detail_capteur(
    id_cap: UUID,
    seuil_heures: int = Query(default=24, ge=1, le=8760),
    conn: psycopg.Connection = Depends(get_conn),
):
    """Détail d'un capteur par UUID (public.capteur + zone + proprietaire + dernière mesure)."""
    sql = """
        SELECT
            c.uuid_capteur AS id,
            c.uuid_capteur,
            c.type_cap,
            c.statut,
            c.lat,
            c.lng,
            c.date_inst,
            c.id_zone,
            z.nom_zone,
            p.id_prop,
            p.nom AS proprietaire_nom,
            p.type_prop,
            m.valeur AS derniere_valeur,
            m.unite,
            m.date_mesure AS derniere_date,
            m.heure_mesure AS derniere_heure,
            CASE
                WHEN m.date_mesure IS NOT NULL AND m.heure_mesure IS NOT NULL
                THEN (m.date_mesure + m.heure_mesure)::timestamp AT TIME ZONE %(tz)s
            END AS derniere_mesure_at
        FROM public.capteur c
        JOIN public.zone z ON z.id_zone = c.id_zone
        JOIN public.proprietaire p ON p.id_prop = c.id_prop
        LEFT JOIN LATERAL (
            SELECT valeur, unite, date_mesure, heure_mesure
            FROM public.mesure
            WHERE uuid_capteur = c.uuid_capteur
            ORDER BY date_mesure DESC, heure_mesure DESC, id_mesure DESC
            LIMIT 1
        ) m ON TRUE
        WHERE c.uuid_capteur = %(id_cap)s;
    """
    try:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(
                sql,
                {"id_cap": id_cap, "tz": settings.app_timezone},
            )
            row = cur.fetchone()
    except psycopg.Error as exc:
        raise HTTPException(
            status_code=500, detail="Erreur SQL lors de la lecture du capteur"
        ) from exc

    if not row:
        raise HTTPException(status_code=404, detail="Capteur introuvable")

    return _enrichir_capteur(dict(row), seuil_heures=seuil_heures)
