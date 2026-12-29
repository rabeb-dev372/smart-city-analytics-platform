-- ============================================================================
-- 03_queries_validation.sql
-- Requêtes de validation métiers — Smart City Analytics Platform (Neo-Sousse 2030)
-- À exécuter APRÈS 01_schema.sql, 02_seed_minimal.sql, 05_seed_demo.sql, 04_views.sql
-- ============================================================================

-- Q1 : Qualité de l'air / mesures récentes par zone, type et unité (périmètre élargi 10j)
SELECT
  z.nom_zone,
  c.type_cap,
  m.unite,
  COUNT(m.id_mesure)        AS nb_mesures,
  ROUND(AVG(m.valeur), 2)   AS valeur_moyenne,
  MAX(m.date_mesure)        AS derniere_date
FROM mesure m
JOIN capteur c ON c.uuid_capteur = m.uuid_capteur
JOIN zone z    ON z.id_zone = c.id_zone
WHERE m.date_mesure >= ((NOW() AT TIME ZONE 'Africa/Tunis')::date - INTERVAL '10 days')
  AND c.statut <> 'retire'
GROUP BY z.nom_zone, c.type_cap, m.unite
ORDER BY z.nom_zone, c.type_cap, m.unite;

-- Q2 : Disponibilité / état brut du parc de capteurs par zone (comparatif avec v_zones_disponibilite)
SELECT
  z.nom_zone,
  COUNT(c.uuid_capteur)                                            AS total_capteurs,
  COUNT(*) FILTER (WHERE c.statut = 'actif')                       AS actifs,
  COUNT(*) FILTER (WHERE c.statut = 'maintenance')                 AS en_maintenance,
  COUNT(*) FILTER (WHERE c.statut = 'hors_ligne')                  AS hors_ligne,
  COUNT(*) FILTER (WHERE c.statut = 'retire')                      AS retires,
  ROUND(
    100.0 * COUNT(*) FILTER (WHERE c.statut = 'actif') / NULLIF(COUNT(c.uuid_capteur) FILTER (WHERE c.statut <> 'retire'), 0),
    1
  ) AS taux_dispo_hors_retire_pct
FROM zone z
LEFT JOIN capteur c ON c.id_zone = z.id_zone
GROUP BY z.nom_zone
ORDER BY taux_dispo_hors_retire_pct DESC NULLS LAST, z.nom_zone;

-- Q3 : Engagement citoyen (score, participation aux consultations, mobilité préférée)
SELECT
  cit.id_cit,
  cit.nom,
  z.nom_zone,
  cit.score,
  COUNT(DISTINCT p.id_cons) AS nb_consultations,
  STRING_AGG(DISTINCT mm.nom_m, ', ' ORDER BY mm.nom_m) AS mobilites_preferees
FROM citoyen cit
LEFT JOIN zone z            ON z.id_zone = cit.id_zone
LEFT JOIN participer p       ON p.id_cit = cit.id_cit
LEFT JOIN prefere pr        ON pr.id_cit = cit.id_cit
LEFT JOIN moyen_mobilite mm ON mm.id_moyen = pr.id_moyen
GROUP BY cit.id_cit, cit.nom, z.nom_zone, cit.score
ORDER BY cit.score DESC, cit.nom;

-- Q4 : Impact CO2 / économies générées par les trajets et véhicules
SELECT
  v.imm,
  v.type_v,
  v.energie,
  COUNT(t.id_trajet)                      AS nb_trajets,
  COALESCE(SUM(t.duree_min), 0)           AS duree_totale_min,
  COALESCE(SUM(t.economie_co2), 0)        AS economie_co2_totale
FROM vehicule v
LEFT JOIN trajet t ON t.imm = v.imm
GROUP BY v.imm, v.type_v, v.energie
ORDER BY economie_co2_totale DESC, v.imm;

-- Q5 : Suivi de maintenance (nature, validation IA, coûts, techniciens intervenants)
SELECT
    COUNT(DISTINCT i.id_inv)                                    AS nb_interventions_predictives,
    COALESCE(SUM(i.impact_co2), 0)::NUMERIC(12, 4)              AS economie_co2_totale,
    COALESCE(AVG(i.impact_co2), 0)::NUMERIC(12, 4)              AS economie_co2_moyenne,
    COALESCE(SUM(i.cout), 0)::NUMERIC(12, 2)                    AS cout_total,
    COALESCE(SUM(i.duree_min), 0)                               AS duree_totale_min,
    COUNT(DISTINCT i.id_inv) FILTER (WHERE i.validation_ia)     AS nb_validees_ia,
    STRING_AGG(DISTINCT (t.prenom || ' ' || t.nom), ', ')       AS techniciens
FROM public.intervention i
LEFT JOIN public.intervenir iv ON iv.id_inv = i.id_inv
LEFT JOIN public.technicien t  ON t.id_tech = iv.id_tech
WHERE i.nature = 'predictive'
  AND i.statut = 'validee'
  AND i.validee_le IS NOT NULL
  AND DATE_TRUNC('month', i.date_inv) = DATE_TRUNC('month', (NOW() AT TIME ZONE 'Africa/Tunis')::date);

-- ============================================================================
-- Analyse de performance (EXPLAIN ANALYZE + BUFFERS)
-- ============================================================================

EXPLAIN (ANALYZE, BUFFERS)
SELECT m.id_mesure, m.valeur, m.unite, m.date_mesure, m.heure_mesure
FROM mesure m
WHERE m.uuid_capteur = 'c0000000-0000-0000-0000-000000000001'
  AND m.date_mesure >= ((NOW() AT TIME ZONE 'Africa/Tunis')::date - INTERVAL '10 days')
ORDER BY m.date_mesure DESC, m.heure_mesure DESC;

EXPLAIN (ANALYZE, BUFFERS)
SELECT id_cit, nom, score
FROM citoyen
WHERE score >= 70
ORDER BY score DESC;

EXPLAIN (ANALYZE, BUFFERS)
SELECT id_inv, date_inv, nature, cout
FROM intervention
WHERE nature = 'predictive'
  AND statut = 'validee'
ORDER BY date_inv DESC;

-- ============================================================================
-- Vérification des vues & intégrité métier
-- ============================================================================

SELECT * FROM v_capteurs_etat_actuel LIMIT 10;
SELECT * FROM v_zones_pollution_24h;
SELECT * FROM v_zones_disponibilite;
SELECT * FROM v_citoyens_engagement LIMIT 10;
SELECT * FROM v_interventions_predictives_mois;
SELECT * FROM v_trajets_autonomes_co2 LIMIT 10;
SELECT * FROM v_vehicules_derniere_position;

-- Doit retourner 0 ligne (aucun conflit intervenant / valideur)
SELECT
    i.id_inv,
    COUNT(DISTINCT iv.id_tech) AS nb_intervenants,
    COUNT(DISTINCT va.id_tech) AS nb_valideurs,
    BOOL_OR(iv.id_tech = va.id_tech) AS conflit_auto_validation
FROM intervention i
LEFT JOIN intervenir iv ON iv.id_inv = i.id_inv
LEFT JOIN valider va    ON va.id_inv = i.id_inv
WHERE i.statut = 'validee'
GROUP BY i.id_inv
HAVING COUNT(DISTINCT iv.id_tech) < 1
    OR COUNT(DISTINCT va.id_tech) < 1
    OR BOOL_OR(iv.id_tech = va.id_tech);

EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM v_zones_pollution_24h;

EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM v_zones_disponibilite;
