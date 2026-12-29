-- Au lieu de réécrire des jointures complexes partout, chaque vue répond à un besoin précis du cahier des charges.
BEGIN;

-- V1 : État actuel de chaque capteur (dernière mesure + unité portée par mesure)
CREATE OR REPLACE VIEW v_capteurs_etat_actuel AS
WITH derniere_mesure AS (
    SELECT DISTINCT ON (m.uuid_capteur)
        m.uuid_capteur,
        m.valeur       AS derniere_valeur,
        m.unite        AS derniere_unite,
        m.date_mesure  AS derniere_date,
        m.heure_mesure AS derniere_heure,
        ((m.date_mesure + m.heure_mesure)::timestamp AT TIME ZONE 'Africa/Tunis') AS derniere_obs
    FROM mesure m
    ORDER BY m.uuid_capteur, m.date_mesure DESC, m.heure_mesure DESC, m.id_mesure DESC
),
intervention_bloquante AS (
    SELECT DISTINCT i.uuid_capteur
    FROM intervention i
    WHERE i.nature IN ('corrective', 'curative')
      AND (i.statut <> 'validee' OR i.validee_le IS NULL)
      AND i.statut <> 'annulee'
)
SELECT
    c.uuid_capteur,
    c.type_cap,
    dm.derniere_unite                                 AS unite,
    c.statut,
    c.lat,
    c.lng,
    c.date_inst,
    z.id_zone,
    z.nom_zone,
    p.id_prop,
    p.nom                                             AS proprietaire_nom,
    p.type_prop,
    dm.derniere_valeur,
    dm.derniere_unite,
    dm.derniere_date,
    dm.derniere_heure,
    dm.derniere_obs,
    (ib.uuid_capteur IS NOT NULL)                     AS a_intervention_bloquante,
    (
        c.statut = 'actif'
        AND ib.uuid_capteur IS NULL
        AND dm.derniere_obs >= (NOW() - INTERVAL '24 hours')
    )                                                 AS est_operationnel_24h
FROM capteur c
JOIN zone z          ON z.id_zone   = c.id_zone
JOIN proprietaire p  ON p.id_prop   = c.id_prop
LEFT JOIN derniere_mesure dm        ON dm.uuid_capteur = c.uuid_capteur
LEFT JOIN intervention_bloquante ib ON ib.uuid_capteur = c.uuid_capteur;

-- V2 : Q1 — Zones les plus polluées sur les dernières 24 heures (groupé par m.unite)
CREATE OR REPLACE VIEW v_zones_pollution_24h AS
WITH intervention_bloquante AS (
    SELECT DISTINCT i.uuid_capteur
    FROM intervention i
    WHERE i.nature IN ('corrective', 'curative')
      AND (i.statut <> 'validee' OR i.validee_le IS NULL)
      AND i.statut <> 'annulee'
)
SELECT
    z.id_zone,
    z.nom_zone,
    m.unite,
    ROUND(AVG(m.valeur)::NUMERIC, 2)                              AS moyenne_pollution,
    ROUND(MIN(m.valeur)::NUMERIC, 2)                              AS min_pollution,
    ROUND(MAX(m.valeur)::NUMERIC, 2)                              AS pic_pollution,
    COUNT(m.id_mesure)                                            AS nb_mesures,
    COUNT(DISTINCT c.uuid_capteur)                                AS nb_capteurs,
    ROUND(AVG(c.lat)::NUMERIC, 6)                                 AS lat,
    ROUND(AVG(c.lng)::NUMERIC, 6)                                 AS lng,
    BOOL_OR(c.statut <> 'actif' OR ib.uuid_capteur IS NOT NULL)   AS alerte_qualite_donnee,
    CASE
        WHEN AVG(m.valeur) <= 15 THEN 'Bon'
        WHEN AVG(m.valeur) <= 25 THEN 'Modéré'
        WHEN AVG(m.valeur) <= 35 THEN 'Dégradé'
        ELSE 'Alerte'
    END                                                           AS niveau_qualite
FROM zone z
JOIN capteur c ON c.id_zone = z.id_zone AND c.type_cap = 'qualite_air'
JOIN mesure m  ON m.uuid_capteur = c.uuid_capteur
LEFT JOIN intervention_bloquante ib ON ib.uuid_capteur = c.uuid_capteur
WHERE ((m.date_mesure + m.heure_mesure)::timestamp AT TIME ZONE 'Africa/Tunis')
      >= (NOW() - INTERVAL '24 hours')
GROUP BY z.id_zone, z.nom_zone, m.unite
ORDER BY moyenne_pollution DESC, pic_pollution DESC, z.nom_zone ASC;

-- V3, V4, V5, V6, V7 
CREATE OR REPLACE VIEW v_zones_disponibilite AS
SELECT
    z.id_zone,
    z.nom_zone,
    COUNT(e.uuid_capteur)                                               AS total_capteurs,
    COUNT(e.uuid_capteur) FILTER (WHERE e.statut <> 'retire')           AS total_parc_actif,
    COUNT(e.uuid_capteur) FILTER (WHERE e.est_operationnel_24h)         AS capteurs_actifs,
    COUNT(e.uuid_capteur) FILTER (WHERE e.statut = 'maintenance')       AS capteurs_maintenance,
    COUNT(e.uuid_capteur) FILTER (WHERE e.statut = 'hors_ligne')        AS capteurs_hors_ligne,
    COUNT(e.uuid_capteur) FILTER (WHERE e.statut = 'retire')            AS capteurs_retires,
    COALESCE(
        ROUND(
            (
                100.0 * COUNT(e.uuid_capteur) FILTER (WHERE e.est_operationnel_24h)
                / NULLIF(COUNT(e.uuid_capteur) FILTER (WHERE e.statut <> 'retire'), 0)
            )::NUMERIC,
            2
        ),
        0.00
    )::NUMERIC(5, 2)                                                    AS taux_disponibilite_pct
FROM zone z
LEFT JOIN v_capteurs_etat_actuel e ON e.id_zone = z.id_zone
GROUP BY z.id_zone, z.nom_zone
ORDER BY taux_disponibilite_pct DESC, z.nom_zone ASC;

CREATE OR REPLACE VIEW v_citoyens_engagement AS
WITH mobilite_score AS (
    SELECT
        pr.id_cit,
        COUNT(DISTINCT pr.id_moyen) AS nb_moyens_mobilite,
        STRING_AGG(DISTINCT mm.nom_m, ', ' ORDER BY mm.nom_m) AS moyens_preferes,
        LEAST(
            COALESCE(SUM(
                CASE LOWER(pr.id_moyen)
                    WHEN 'velo'             THEN 15
                    WHEN 'marche'           THEN 15
                    WHEN 'transport_commun' THEN 10
                    WHEN 'bus'              THEN 10
                    WHEN 'electrique'       THEN 10
                    WHEN 'hybride'          THEN 5
                    ELSE 0
                END
            ), 0),
            30
        ) AS bonus_mobilite
    FROM prefere pr
    JOIN moyen_mobilite mm ON mm.id_moyen = pr.id_moyen
    GROUP BY pr.id_cit
),
consultations_score AS (
    SELECT p.id_cit, COUNT(DISTINCT p.id_cons) AS nb_consultations
    FROM participer p
    GROUP BY p.id_cit
),
stats_consultations AS (
    SELECT COUNT(*)::NUMERIC AS total_consultations FROM consultation
)
SELECT
    c.id_cit,
    c.nom,
    z.nom_zone,
    c.score                                                   AS score_ecologique,
    COALESCE(cs.nb_consultations, 0)                          AS nb_consultations,
    COALESCE(ms.nb_moyens_mobilite, 0)                        AS nb_moyens_mobilite,
    ms.moyens_preferes,
    ROUND(
        (
            100.0 * (
                0.50 * (COALESCE(c.score, 0)::NUMERIC / 100.0)
                + 0.30 * LEAST(
                    COALESCE(cs.nb_consultations, 0)::NUMERIC
                    / NULLIF(sc.total_consultations, 0),
                    1.0
                )
                + 0.20 * (LEAST(GREATEST(COALESCE(ms.bonus_mobilite, 0), 0), 30)::NUMERIC / 30.0)
            )
        )::NUMERIC,
        2
    )                                                         AS indice_engagement
FROM citoyen c
LEFT JOIN zone z ON z.id_zone = c.id_zone
LEFT JOIN consultations_score cs ON cs.id_cit = c.id_cit
LEFT JOIN mobilite_score ms ON ms.id_cit = c.id_cit
CROSS JOIN stats_consultations sc
ORDER BY indice_engagement DESC, c.score DESC, nb_consultations DESC, c.nom ASC;

CREATE OR REPLACE VIEW v_interventions_predictives_mois AS
SELECT
    TO_CHAR(DATE_TRUNC('month', (NOW() AT TIME ZONE 'Africa/Tunis')::date), 'YYYY-MM') AS mois,
    COUNT(DISTINCT i.id_inv)                               AS nb_interventions,
    COALESCE(SUM(i.impact_co2), 0)::NUMERIC(12, 4)         AS economie_co2_totale,
    COALESCE(AVG(i.impact_co2), 0)::NUMERIC(12, 4)         AS economie_co2_moyenne,
    COALESCE(SUM(i.cout), 0)::NUMERIC(12, 2)               AS cout_total,
    COALESCE(SUM(i.duree_min), 0)                          AS duree_totale_min,
    COUNT(DISTINCT i.id_inv) FILTER (WHERE i.validation_ia) AS nb_validation_ia
FROM intervention i
WHERE i.nature = 'predictive'
  AND i.statut = 'validee'
  AND i.validee_le IS NOT NULL
  AND DATE_TRUNC('month', i.date_inv) = DATE_TRUNC('month', (NOW() AT TIME ZONE 'Africa/Tunis')::date);

CREATE OR REPLACE VIEW v_trajets_autonomes_co2 AS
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
FROM trajet t
JOIN vehicule v        ON v.imm = t.imm
LEFT JOIN zone z_dep   ON z_dep.id_zone = t.id_zone_depart
LEFT JOIN zone z_arr   ON z_arr.id_zone = t.id_zone_arrivee
WHERE LOWER(v.type_v) LIKE '%autonome%'
ORDER BY t.economie_co2 DESC, t.date_depart DESC, t.heure_depart DESC;

CREATE OR REPLACE VIEW v_vehicules_derniere_position AS
SELECT DISTINCT ON (v.imm)
    v.imm,
    v.type_v,
    v.energie,
    (LOWER(v.type_v) LIKE '%autonome%') AS est_autonome,
    p.date_pos,
    p.heure_pos,
    p.lat,
    p.lng,
    p.vitesse
FROM vehicule v
LEFT JOIN position p ON p.imm = v.imm
ORDER BY v.imm, p.date_pos DESC, p.heure_pos DESC;

COMMIT;
