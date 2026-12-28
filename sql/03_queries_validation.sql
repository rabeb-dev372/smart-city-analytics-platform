-- ============================================================================
-- 03_queries_validation.sql
-- Requêtes de validation métiers — Smart City Analytics Platform (Neo-Sousse 2030)
-- ============================================================================

-- Q1 : Qualité de l'air / mesures récentes par zone et type de capteur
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
GROUP BY z.nom_zone, c.type_cap, m.unite
ORDER BY z.nom_zone, c.type_cap;

-- Q2 : Disponibilité / état du parc de capteurs par zone
SELECT
  z.nom_zone,
  COUNT(c.uuid_capteur)                                            AS total_capteurs,
  COUNT(*) FILTER (WHERE c.statut = 'actif')                       AS actifs,
  COUNT(*) FILTER (WHERE c.statut = 'maintenance')                 AS en_maintenance,
  COUNT(*) FILTER (WHERE c.statut = 'hors_ligne')                  AS hors_ligne,
  ROUND(
    100.0 * COUNT(*) FILTER (WHERE c.statut = 'actif') / NULLIF(COUNT(c.uuid_capteur), 0),
    1
  ) AS taux_dispo_pct
FROM zone z
LEFT JOIN capteur c ON c.id_zone = z.id_zone
GROUP BY z.nom_zone
ORDER BY taux_dispo_pct DESC, z.nom_zone;

-- Q3 : Engagement citoyen (score, participation aux consultations, mobilité préférée)
SELECT
  cit.id_cit,
  cit.nom,
  z.nom_zone,
  cit.score,
  COUNT(DISTINCT p.id_cons) AS nb_consultations,
  STRING_AGG(DISTINCT mm.nom_m, ', ' ORDER BY mm.nom_m) AS mobilites_preferees
FROM citoyen cit
JOIN zone z          ON z.id_zone = cit.id_zone
LEFT JOIN participer p      ON p.id_cit = cit.id_cit
LEFT JOIN prefere pr       ON pr.id_cit = cit.id_cit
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
  AND DATE_TRUNC('month', i.date_inv) = DATE_TRUNC('month', (NOW() AT TIME ZONE 'Africa/Tunis')::date);


-- ============================================================================
-- Analyse de performance (EXPLAIN ANALYZE + BUFFERS)
-- ============================================================================

EXPLAIN (ANALYZE, BUFFERS)
SELECT m.id_mesure, m.valeur, m.date_mesure
FROM mesure m
WHERE m.uuid_capteur = 'c0000000-0000-0000-0000-000000000001'
  AND m.date_mesure >= ((NOW() AT TIME ZONE 'Africa/Tunis')::date - INTERVAL '10 days')
  ORDER BY m.date_mesure DESC;

EXPLAIN (ANALYZE, BUFFERS)
SELECT id_cit, nom, score
FROM citoyen
WHERE score >= 70
ORDER BY score DESC;

EXPLAIN (ANALYZE, BUFFERS)
SELECT id_inv, date_inv, nature, cout
FROM intervention
WHERE nature = 'predictive'
ORDER BY date_inv DESC;
