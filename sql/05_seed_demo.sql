-- ============================================================================
-- 05_seed_demo.sql
-- Jeu de données de démonstration réaliste, RELATIF À LA DATE DU JOUR (Africa/Tunis).
-- Sans conflit d'ID, d'email ni de consultation avec 02_seed_minimal.sql.
-- Toutes les interventions 'validee' respectent la règle des >= 2 techniciens distincts.
-- À exécuter APRÈS 01_schema.sql, 02_seed_minimal.sql et 04_views.sql.
-- ============================================================================

BEGIN;

CREATE TEMP TABLE _now AS
SELECT
    (CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis')                                 AS t,
    (CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis')::date                           AS d,
    date_trunc('month', CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis')::date        AS debut_mois;

-- Garde-fou : s'assurer que les types exigés existent dans type_capteur
INSERT INTO type_capteur (type_cap) VALUES
    ('trafic'),
    ('energie'),
    ('dechets'),
    ('eclairage')
ON CONFLICT (type_cap) DO NOTHING;
-- Garde-fou : propriétaires référencés par les capteurs de démo
INSERT INTO proprietaire (id_prop, nom, type_prop, email, telephone, address) VALUES
    ('b0000000-0000-0000-0000-000000000001', 'Municipalité de Sousse', 'public', 'municipalite@example.com', NULL, 'Sousse'),
    ('b0000000-0000-0000-0000-000000000002', 'Société Exemple',        'prive',  'societe@example.com',      NULL, 'Sahloul, Sousse'),
    ('b0000000-0000-0000-0000-000000000003', 'Opérateur Mobilité Urbaine', 'prive', 'mobilite@example.tn', '+216 73 000 003', 'Sousse Centre')
ON CONFLICT (id_prop) DO NOTHING;



-- Garde-fou : propriétaires référencés par les capteurs de démo
INSERT INTO proprietaire (id_prop, nom, type_prop, email, telephone, address) VALUES
    ('b0000000-0000-0000-0000-000000000001', 'Municipalité de Sousse', 'public', 'municipalite@example.com', NULL, 'Sousse'),
    ('b0000000-0000-0000-0000-000000000002', 'Société Exemple',        'prive',  'societe@example.com',      NULL, 'Sahloul, Sousse'),
    ('b0000000-0000-0000-0000-000000000003', 'Opérateur Mobilité Urbaine', 'prive', 'mobilite@example.tn', '+216 73 000 003', 'Sousse Centre')
ON CONFLICT (id_prop) DO NOTHING;
-- ---------------------------------------------------------------- Q1/Q2 : capteurs complémentaires
INSERT INTO capteur (uuid_capteur, statut, lng, lat, date_inst, id_prop, type_cap, id_zone) VALUES
    ('c0000000-0000-0000-0000-000000000009', 'actif',       10.593000, 35.834000, '2026-03-01', 'b0000000-0000-0000-0000-000000000002', 'qualite_air', 'a0000000-0000-0000-0000-000000000002'),
    ('c0000000-0000-0000-0000-000000000010', 'actif',       10.591000, 35.793000, '2026-03-12', 'b0000000-0000-0000-0000-000000000001', 'qualite_air', 'a0000000-0000-0000-0000-000000000005'),
    ('c0000000-0000-0000-0000-000000000011', 'maintenance', 10.599000, 35.862000, '2026-04-20', 'b0000000-0000-0000-0000-000000000001', 'qualite_air', 'a0000000-0000-0000-0000-000000000006'),
    ('c0000000-0000-0000-0000-000000000012', 'actif',       10.613000, 35.851000, '2026-05-02', 'b0000000-0000-0000-0000-000000000001', 'qualite_air', 'a0000000-0000-0000-0000-000000000003'),
    ('c0000000-0000-0000-0000-000000000013', 'actif',       10.638000, 35.827000, '2026-06-02', 'b0000000-0000-0000-0000-000000000001', 'bruit',       'a0000000-0000-0000-0000-000000000001'),
    ('c0000000-0000-0000-0000-000000000014', 'retire',      10.592000, 35.835000, '2025-11-02', 'b0000000-0000-0000-0000-000000000002', 'bruit',       'a0000000-0000-0000-0000-000000000002'),
    ('c0000000-0000-0000-0000-000000000015', 'actif',       10.580000, 35.730000, '2026-07-02', 'b0000000-0000-0000-0000-000000000001', 'qualite_air', 'a0000000-0000-0000-0000-000000000004'),
    ('c0000000-0000-0000-0000-000000000016', 'actif',       10.642500, 35.829500, '2026-07-10', 'b0000000-0000-0000-0000-000000000003', 'trafic',      'a0000000-0000-0000-0000-000000000001'),
    ('c0000000-0000-0000-0000-000000000017', 'actif',       10.595500, 35.838000, '2026-07-12', 'b0000000-0000-0000-0000-000000000003', 'trafic',      'a0000000-0000-0000-0000-000000000002'),
    ('c0000000-0000-0000-0000-000000000018', 'actif',       10.616000, 35.847500, '2026-07-15', 'b0000000-0000-0000-0000-000000000002', 'energie',     'a0000000-0000-0000-0000-000000000003'),
    ('c0000000-0000-0000-0000-000000000019', 'actif',       10.635000, 35.824000, '2026-07-20', 'b0000000-0000-0000-0000-000000000001', 'energie',     'a0000000-0000-0000-0000-000000000001'),
    ('c0000000-0000-0000-0000-000000000020', 'actif',       10.583000, 35.731500, '2026-08-01', 'b0000000-0000-0000-0000-000000000001', 'dechets',     'a0000000-0000-0000-0000-000000000004'),
    ('c0000000-0000-0000-0000-000000000021', 'actif',       10.598000, 35.859000, '2026-08-05', 'b0000000-0000-0000-0000-000000000002', 'dechets',     'a0000000-0000-0000-0000-000000000006'),
    ('c0000000-0000-0000-0000-000000000022', 'actif',       10.592000, 35.795000, '2026-08-12', 'b0000000-0000-0000-0000-000000000001', 'eclairage',   'a0000000-0000-0000-0000-000000000005'),
    ('c0000000-0000-0000-0000-000000000023', 'hors_ligne',  10.538000, 35.872000, '2026-08-18', 'b0000000-0000-0000-0000-000000000001', 'eclairage',   'a0000000-0000-0000-0000-000000000008'),
    ('c0000000-0000-0000-0000-000000000024', 'actif',       10.567500, 35.870500, '2026-08-22', 'b0000000-0000-0000-0000-000000000002', 'energie',     'a0000000-0000-0000-0000-000000000007')
ON CONFLICT (uuid_capteur) DO NOTHING;

-- ---------------------------------------------------------------- Q1 : mesures horaires (48 h)
CREATE TEMP TABLE _profil (uuid_capteur UUID, base NUMERIC, amp NUMERIC, arret_h INT);
INSERT INTO _profil VALUES
    ('c0000000-0000-0000-0000-000000000001',  21,   9,  0),
    ('c0000000-0000-0000-0000-000000000004',  29,  11,  0),
    ('c0000000-0000-0000-0000-000000000015',  31,  10,  0),
    ('c0000000-0000-0000-0000-000000000009',  17,   7,  0),
    ('c0000000-0000-0000-0000-000000000010',  12,   5,  0),
    ('c0000000-0000-0000-0000-000000000012',  19,   8,  0),
    ('c0000000-0000-0000-0000-000000000011',  24,   8, 30),
    ('c0000000-0000-0000-0000-000000000007',  36,  12, 72),
    ('c0000000-0000-0000-0000-000000000002',  18,   5,  0),
    ('c0000000-0000-0000-0000-000000000006',  19,   5,  0),
    ('c0000000-0000-0000-0000-000000000008',  16,   4,  0),
    ('c0000000-0000-0000-0000-000000000005',  56,   9,  0),
    ('c0000000-0000-0000-0000-000000000013',  62,  10,  0),
    ('c0000000-0000-0000-0000-000000000003',  60,   8, 30),
    ('c0000000-0000-0000-0000-000000000016', 420, 260,  0),
    ('c0000000-0000-0000-0000-000000000017', 350, 210,  0),
    ('c0000000-0000-0000-0000-000000000018', 290, 110,  0),
    ('c0000000-0000-0000-0000-000000000019', 340, 130,  0),
    ('c0000000-0000-0000-0000-000000000024', 180,  75,  0),
    ('c0000000-0000-0000-0000-000000000020',  68,  20,  0),
    ('c0000000-0000-0000-0000-000000000021',  52,  22,  0),
    ('c0000000-0000-0000-0000-000000000022', 140, 120,  0),
    ('c0000000-0000-0000-0000-000000000023', 110,  90, 40);

INSERT INTO mesure (date_mesure, heure_mesure, valeur, unite, uuid_capteur)
SELECT s.ts::date, s.ts::time(0), s.valeur, s.unite, s.uuid_capteur
FROM (
    SELECT
        p.uuid_capteur,
        g.ts,
        CASE c.type_cap
            WHEN 'qualite_air' THEN 'µg/m3'
            WHEN 'temperature' THEN '°C'
            WHEN 'bruit'       THEN 'dB'
            WHEN 'trafic'      THEN 'veh/h'
            WHEN 'energie'     THEN 'kWh'
            WHEN 'dechets'     THEN '%'
            WHEN 'eclairage'   THEN 'lux'
            ELSE 'brut'
        END AS unite,
        GREATEST(
            0,
            ROUND((
                p.base
                + CASE c.type_cap
                    WHEN 'qualite_air' THEN p.amp * (exp(-power(extract(hour FROM g.ts) - 8, 2) / 8.0)
                                                   + exp(-power(extract(hour FROM g.ts) - 18, 2) / 8.0)) / 2
                    WHEN 'trafic'      THEN p.amp * (exp(-power(extract(hour FROM g.ts) - 8, 2) / 6.0)
                                                   + exp(-power(extract(hour FROM g.ts) - 18, 2) / 6.0))
                    WHEN 'eclairage'   THEN CASE WHEN extract(hour FROM g.ts) BETWEEN 6 AND 18 THEN p.amp * 0.1 ELSE p.amp END
                    WHEN 'dechets'     THEN p.amp * ((extract(hour FROM g.ts)) / 24.0) - p.amp * 0.4
                    ELSE p.amp * sin((extract(hour FROM g.ts) - 9) / 24.0 * 2 * pi())
                  END
                + ((abs(hashtext(p.uuid_capteur::text || g.ts::text)) % 200) - 100) / 100.0 * (p.amp * 0.12)
            )::numeric, 2)
        ) AS valeur
    FROM _profil p
    JOIN capteur c ON c.uuid_capteur = p.uuid_capteur
    CROSS JOIN _now n
    CROSS JOIN LATERAL generate_series(
        date_trunc('hour', n.t) - interval '47 hours',
        date_trunc('hour', n.t),
        interval '1 hour'
    ) AS g(ts)
    WHERE g.ts <= n.t - p.arret_h * interval '1 hour'
) s
WHERE NOT EXISTS (
    SELECT 1 FROM mesure m
    WHERE m.uuid_capteur = s.uuid_capteur
      AND m.date_mesure = s.ts::date
      AND m.heure_mesure = s.ts::time(0)
);

-- ---------------------------------------------------------------- Q3 : citoyens engagés additionnels
INSERT INTO citoyen (id_cit, nom, adresse, score, email, tel, id_zone) VALUES
    ('f0000000-0000-0000-0000-000000000008', 'Rania Ben Salah', 'Avenue 14 Janvier, Sahloul', 97, 'rania.bs@example.tn',  '+216 55 200 008', 'a0000000-0000-0000-0000-000000000002'),
    ('f0000000-0000-0000-0000-000000000009', 'Omar Trabelsi',   'Rue de la Médina',           88, 'omar.t@example.tn',    '+216 55 200 009', 'a0000000-0000-0000-0000-000000000001'),
    ('f0000000-0000-0000-0000-000000000010', 'Ines Gharbi',     'Avenue de la Liberté',       79, 'ines.g@example.tn',    '+216 55 200 010', 'a0000000-0000-0000-0000-000000000004'),
    ('f0000000-0000-0000-0000-000000000011', 'Walid Jlassi',    'Hay Riadh Nord',             33, 'walid.j@example.tn',   '+216 55 200 011', 'a0000000-0000-0000-0000-000000000005'),
    ('f0000000-0000-0000-0000-000000000012', 'Sarra Mejri',     'Khezama Est',                71, 'sarra.m@example.tn',   '+216 55 200 012', 'a0000000-0000-0000-0000-000000000003')
ON CONFLICT (id_cit) DO NOTHING;

INSERT INTO consultation (id_cons, titre, date_cons) VALUES
    ('10000000-0000-0000-0000-000000000004', 'Zones à faibles émissions (ZFE)',          (SELECT d - 12 FROM _now)),
    ('10000000-0000-0000-0000-000000000005', 'Plan de réduction du bruit urbain',        (SELECT d - 7  FROM _now)),
    ('10000000-0000-0000-0000-000000000006', 'Extension des lignes de bus électriques',  (SELECT d - 2  FROM _now))
ON CONFLICT (id_cons) DO NOTHING;

INSERT INTO participer (id_cit, id_cons) VALUES
    ('f0000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000001'),
    ('f0000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000002'),
    ('f0000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000003'),
    ('f0000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000004'),
    ('f0000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000005'),
    ('f0000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000006'),
    ('f0000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000001'),
    ('f0000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000004'),
    ('f0000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000006'),
    ('f0000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000004'),
    ('f0000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000005'),
    ('f0000000-0000-0000-0000-000000000010', '10000000-0000-0000-0000-000000000005'),
    ('f0000000-0000-0000-0000-000000000012', '10000000-0000-0000-0000-000000000006'),
    ('f0000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000001')
ON CONFLICT (id_cit, id_cons) DO NOTHING;

INSERT INTO prefere (id_cit, id_moyen) VALUES
    ('f0000000-0000-0000-0000-000000000008', 'velo'),
    ('f0000000-0000-0000-0000-000000000008', 'marche'),
    ('f0000000-0000-0000-0000-000000000008', 'electrique'),
    ('f0000000-0000-0000-0000-000000000009', 'bus'),
    ('f0000000-0000-0000-0000-000000000009', 'marche'),
    ('f0000000-0000-0000-0000-000000000010', 'velo'),
    ('f0000000-0000-0000-0000-000000000011', 'bus'),
    ('f0000000-0000-0000-0000-000000000012', 'transport_commun')
ON CONFLICT (id_cit, id_moyen) DO NOTHING;

-- ---------------------------------------------------------------- Q4 : interventions
INSERT INTO intervention (id_inv, date_inv, heure_inv, nature, statut, duree_min, cout, impact_co2, validation_ia, validee_le, uuid_capteur)
SELECT
    v.id, v.d, v.h::time, v.nature, v.statut, v.duree, v.cout, v.co2, v.ia,
    CASE WHEN v.statut = 'validee' THEN ((v.d + v.h::time + interval '2 hours') AT TIME ZONE 'Africa/Tunis') END,
    v.capteur
FROM _now n,
LATERAL (VALUES
    ('e0000000-0000-0000-0000-000000000010'::uuid, GREATEST(n.debut_mois, n.d - 1),  '09:00', 'predictive', 'validee',  40,  55.00, 1.20, TRUE,  'c0000000-0000-0000-0000-000000000004'::uuid),
    ('e0000000-0000-0000-0000-000000000011'::uuid, GREATEST(n.debut_mois, n.d - 3),  '11:30', 'predictive', 'validee',  25,  35.00, 0.80, TRUE,  'c0000000-0000-0000-0000-000000000015'::uuid),
    ('e0000000-0000-0000-0000-000000000012'::uuid, GREATEST(n.debut_mois, n.d - 5),  '08:15', 'predictive', 'validee',  50,  70.00, 2.10, TRUE,  'c0000000-0000-0000-0000-000000000009'::uuid),
    ('e0000000-0000-0000-0000-000000000013'::uuid, GREATEST(n.debut_mois, n.d - 8),  '14:00', 'predictive', 'validee',  30,  40.00, 0.95, TRUE,  'c0000000-0000-0000-0000-000000000012'::uuid),
    ('e0000000-0000-0000-0000-000000000014'::uuid, GREATEST(n.debut_mois, n.d - 11), '10:45', 'predictive', 'validee',  45,  65.00, 1.60, TRUE,  'c0000000-0000-0000-0000-000000000010'::uuid),
    ('e0000000-0000-0000-0000-000000000015'::uuid, GREATEST(n.debut_mois, n.d - 2),  '15:20', 'predictive', 'en_cours', 35,  50.00, 0.70, TRUE,  'c0000000-0000-0000-0000-000000000011'::uuid),
    ('e0000000-0000-0000-0000-000000000016'::uuid, GREATEST(n.debut_mois, n.d - 4),  '16:00', 'predictive', 'en_cours', 20,  30.00, 0.40, FALSE, 'c0000000-0000-0000-0000-000000000002'::uuid),
    ('e0000000-0000-0000-0000-000000000017'::uuid, GREATEST(n.debut_mois, n.d - 6),  '09:30', 'corrective', 'validee',  90, 150.00, 0.30, FALSE, 'c0000000-0000-0000-0000-000000000007'::uuid),
    ('e0000000-0000-0000-0000-000000000018'::uuid, GREATEST(n.debut_mois, n.d - 9),  '13:10', 'corrective', 'validee',  75, 120.00, 0.20, FALSE, 'c0000000-0000-0000-0000-000000000003'::uuid),
    ('e0000000-0000-0000-0000-000000000019'::uuid, n.debut_mois - 4,                 '10:00', 'predictive', 'validee',  40,  60.00, 1.10, TRUE,  'c0000000-0000-0000-0000-000000000001'::uuid),
    ('e0000000-0000-0000-0000-000000000020'::uuid, n.debut_mois - 9,                 '10:00', 'predictive', 'validee',  30,  45.00, 0.90, TRUE,  'c0000000-0000-0000-0000-000000000004'::uuid),
    ('e0000000-0000-0000-0000-000000000021'::uuid, n.debut_mois - 15,                '10:00', 'predictive', 'validee',  55,  80.00, 1.40, TRUE,  'c0000000-0000-0000-0000-000000000009'::uuid),
    ('e0000000-0000-0000-0000-000000000022'::uuid, GREATEST(n.debut_mois, n.d - 3),  '11:00', 'predictive', 'validee',  35,  48.00, 1.35, TRUE,  'c0000000-0000-0000-0000-000000000016'::uuid)
) AS v(id, d, h, nature, statut, duree, cout, co2, ia, capteur)
ON CONFLICT (id_inv) DO NOTHING;

-- Ajouter le troisième technicien utilisé dans les interventions de démonstration
INSERT INTO technicien (id_tech, nom, prenom, email)
VALUES (
    'd0000000-0000-0000-0000-000000000003',
    'Demo',
    'Sami',
    'sami.demo@example.com'
)
ON CONFLICT (id_tech) DO NOTHING;

INSERT INTO technicien (id_tech, nom, prenom, email)
VALUES (
    'd0000000-0000-0000-0000-000000000004',
    'Demo',
    'Amine',
    'amine.demo@example.com'
)
ON CONFLICT (id_tech) DO NOTHING;


INSERT INTO intervenir (id_inv, id_tech) VALUES
    ('e0000000-0000-0000-0000-000000000010', 'd0000000-0000-0000-0000-000000000002'),
    ('e0000000-0000-0000-0000-000000000011', 'd0000000-0000-0000-0000-000000000002'),
    ('e0000000-0000-0000-0000-000000000012', 'd0000000-0000-0000-0000-000000000002'),
    ('e0000000-0000-0000-0000-000000000013', 'd0000000-0000-0000-0000-000000000002'),
    ('e0000000-0000-0000-0000-000000000014', 'd0000000-0000-0000-0000-000000000002'),
    ('e0000000-0000-0000-0000-000000000015', 'd0000000-0000-0000-0000-000000000001'),
    ('e0000000-0000-0000-0000-000000000016', 'd0000000-0000-0000-0000-000000000003'),
    ('e0000000-0000-0000-0000-000000000017', 'd0000000-0000-0000-0000-000000000001'),
    ('e0000000-0000-0000-0000-000000000018', 'd0000000-0000-0000-0000-000000000001'),
    ('e0000000-0000-0000-0000-000000000019', 'd0000000-0000-0000-0000-000000000002'),
    ('e0000000-0000-0000-0000-000000000020', 'd0000000-0000-0000-0000-000000000002'),
    ('e0000000-0000-0000-0000-000000000021', 'd0000000-0000-0000-0000-000000000002'),
    ('e0000000-0000-0000-0000-000000000022', 'd0000000-0000-0000-0000-000000000003')
ON CONFLICT (id_inv, id_tech) DO NOTHING;

INSERT INTO valider (id_inv, id_tech) VALUES
    ('e0000000-0000-0000-0000-000000000010', 'd0000000-0000-0000-0000-000000000001'),
    ('e0000000-0000-0000-0000-000000000011', 'd0000000-0000-0000-0000-000000000001'),
    ('e0000000-0000-0000-0000-000000000012', 'd0000000-0000-0000-0000-000000000001'),
    ('e0000000-0000-0000-0000-000000000013', 'd0000000-0000-0000-0000-000000000001'),
    ('e0000000-0000-0000-0000-000000000014', 'd0000000-0000-0000-0000-000000000001'),
    ('e0000000-0000-0000-0000-000000000017', 'd0000000-0000-0000-0000-000000000002'),
    ('e0000000-0000-0000-0000-000000000018', 'd0000000-0000-0000-0000-000000000002'),
    ('e0000000-0000-0000-0000-000000000019', 'd0000000-0000-0000-0000-000000000001'),
    ('e0000000-0000-0000-0000-000000000020', 'd0000000-0000-0000-0000-000000000001'),
    ('e0000000-0000-0000-0000-000000000021', 'd0000000-0000-0000-0000-000000000001'),
    ('e0000000-0000-0000-0000-000000000022', 'd0000000-0000-0000-0000-000000000004')
ON CONFLICT (id_inv, id_tech) DO NOTHING;

-- ---------------------------------------------------------------- Q5 : véhicules autonomes
INSERT INTO vehicule (imm, type_v, energie) VALUES
    ('AUTO-001', 'navette autonome', 'electrique'),
    ('AUTO-002', 'navette autonome', 'electrique'),
    ('AUTO-003', 'bus autonome',     'hybride'),
    ('AUTO-004', 'taxi autonome',    'electrique')
ON CONFLICT (imm) DO NOTHING;

INSERT INTO trajet (duree_min, economie_co2, date_depart, heure_depart, imm, id_zone_depart, id_zone_arrivee)
SELECT v.duree, v.eco, n.d - v.j, v.h::time, v.imm, z1.id_zone, z2.id_zone
FROM _now n,
LATERAL (VALUES
    (35,  6.80::numeric,  1, '08:10', 'AUTO-001', 'Sahloul',        'Sousse Médina'),
    (28,  5.20::numeric,  1, '17:40', 'AUTO-002', 'Hay Riadh',      'Sahloul'),
    (50,  9.40::numeric,  2, '07:50', 'AUTO-003', 'Msaken',         'Sousse Médina'),
    (22,  3.10::numeric,  3, '12:15', 'AUTO-004', 'Hammam Sousse',  'Sousse Médina'),
    (40,  7.90::numeric,  4, '18:05', 'AUTO-001', 'Sousse Médina',  'Khezama'),
    (45,  8.60::numeric,  5, '08:30', 'AUTO-003', 'Akouda',         'Sahloul'),
    (18,  2.20::numeric,  6, '09:45', 'AUTO-002', 'Khezama',        'Sahloul'),
    (33,  4.70::numeric,  8, '16:20', 'AUTO-004', 'Sahloul',        'Hammam Sousse'),
    (55, 11.30::numeric, 10, '07:30', 'AUTO-003', 'Kalâa Kebira',   'Sousse Médina'),
    (30,  5.90::numeric, 12, '19:00', 'AUTO-001', 'Sousse Médina',  'Hay Riadh'),
    (26,  0.00::numeric, 14, '10:10', 'AUTO-002', 'Sahloul',        'Khezama'),
    (38,  6.10::numeric, 17, '13:25', 'AUTO-004', 'Msaken',         'Sahloul'),
    (42,  7.40::numeric, 20, '08:00', 'AUTO-001', 'Hammam Sousse',  'Sahloul'),
    (20,  1.40::numeric, 23, '15:00', 'AUTO-002', 'Hay Riadh',      'Khezama'),
    (30,  1.10::numeric,  2, '09:00', 'TEST-001', 'Sahloul',        'Sousse Médina'),
    (25,  0.90::numeric,  7, '11:00', 'TEST-002', 'Khezama',        'Sahloul')
) AS v(duree, eco, j, h, imm, zd, za)
JOIN zone z1 ON z1.nom_zone = v.zd
JOIN zone z2 ON z2.nom_zone = v.za
WHERE NOT EXISTS (
    SELECT 1 FROM trajet t
    WHERE t.imm = v.imm
      AND t.date_depart = n.d - v.j
      AND t.heure_depart = v.h::time
);

INSERT INTO position (date_pos, heure_pos, lat, lng, vitesse, imm)
SELECT
    g.ts::date,
    g.ts::time(0),
    ROUND((35.825 + 0.01 * sin(k + g.i / 3.0))::numeric, 6),
    ROUND((10.600 + 0.015 * cos(k + g.i / 3.0))::numeric, 6),
    (20 + (g.i * 7 + k * 5) % 25),
    a.imm
FROM _now n
CROSS JOIN (VALUES ('AUTO-001', 1), ('AUTO-002', 2), ('AUTO-003', 3), ('AUTO-004', 4)) AS a(imm, k)
CROSS JOIN LATERAL (
    SELECT ts, row_number() OVER (ORDER BY ts) AS i
    FROM generate_series(
        date_trunc('hour', n.t) - interval '6 hours',
        date_trunc('hour', n.t),
        interval '30 minutes'
    ) AS ts
) g
WHERE NOT EXISTS (
    SELECT 1 FROM position p
    WHERE p.imm = a.imm
      AND p.date_pos = g.ts::date
      AND p.heure_pos = g.ts::time(0)
);

DROP TABLE IF EXISTS _profil;
DROP TABLE IF EXISTS _now;

COMMIT;
