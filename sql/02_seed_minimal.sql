BEGIN;

INSERT INTO zone (id_zone, nom_zone) VALUES
  ('a0000000-0000-0000-0000-000000000001', 'Sousse Médina'),
  ('a0000000-0000-0000-0000-000000000002', 'Sahloul'),
  ('a0000000-0000-0000-0000-000000000003', 'Khezama'),
  ('a0000000-0000-0000-0000-000000000004', 'Msaken'),
  ('a0000000-0000-0000-0000-000000000005', 'Hay Riadh'),
  ('a0000000-0000-0000-0000-000000000006', 'Hammam Sousse'),
  ('a0000000-0000-0000-0000-000000000007', 'Akouda'),
  ('a0000000-0000-0000-0000-000000000008', 'Kalâa Kebira')
ON CONFLICT (id_zone) DO NOTHING;

INSERT INTO proprietaire (id_prop, nom, type_prop, email, telephone, address) VALUES
  ('b0000000-0000-0000-0000-000000000001', 'Municipalité de Sousse', 'public', 'municipalite@example.com', NULL, 'Sousse'),
  ('b0000000-0000-0000-0000-000000000002', 'Société Exemple', 'prive', 'societe@example.com', NULL, 'Sahloul, Sousse')
ON CONFLICT (id_prop) DO NOTHING;

INSERT INTO type_capteur (type_cap) VALUES
  ('qualite_air'), ('temperature'), ('bruit'),('energie')
ON CONFLICT (type_cap) DO NOTHING;

INSERT INTO capteur (uuid_capteur, statut, lng, lat, date_inst, id_prop, type_cap, id_zone) VALUES
  ('c0000000-0000-0000-0000-000000000001', 'actif', 10.640800, 35.825600, '2026-01-15',
   'b0000000-0000-0000-0000-000000000001', 'qualite_air', 'a0000000-0000-0000-0000-000000000001'),
  ('c0000000-0000-0000-0000-000000000002', 'actif', 10.591000, 35.836000, '2026-02-10',
   'b0000000-0000-0000-0000-000000000001', 'temperature', 'a0000000-0000-0000-0000-000000000002'),
  ('c0000000-0000-0000-0000-000000000003', 'maintenance', 10.612000, 35.850000, '2026-03-05',
   'b0000000-0000-0000-0000-000000000002', 'bruit', 'a0000000-0000-0000-0000-000000000003'),
  ('c0000000-0000-0000-0000-000000000004', 'actif', 10.580800, 35.729300, '2026-04-02',
   'b0000000-0000-0000-0000-000000000001', 'qualite_air', 'a0000000-0000-0000-0000-000000000004'),
  ('c0000000-0000-0000-0000-000000000005', 'actif', 10.590000, 35.792000, '2026-04-18',
   'b0000000-0000-0000-0000-000000000001', 'bruit', 'a0000000-0000-0000-0000-000000000005'),
  ('c0000000-0000-0000-0000-000000000006', 'actif', 10.596800, 35.860900, '2026-05-06',
   'b0000000-0000-0000-0000-000000000002', 'temperature', 'a0000000-0000-0000-0000-000000000006'),
  ('c0000000-0000-0000-0000-000000000007', 'hors_ligne', 10.565300, 35.871100, '2026-05-20',
   'b0000000-0000-0000-0000-000000000001', 'qualite_air', 'a0000000-0000-0000-0000-000000000007'),
  ('c0000000-0000-0000-0000-000000000008', 'actif', 10.535000, 35.870000, '2026-06-11',
   'b0000000-0000-0000-0000-000000000002', 'temperature', 'a0000000-0000-0000-0000-000000000008'),
  ('c0000000-0000-0000-0000-000000000009', 'actif', 10.635000, 35.828000, '2026-06-15',
   'b0000000-0000-0000-0000-000000000001', 'energie', 'a0000000-0000-0000-0000-000000000001')
ON CONFLICT (uuid_capteur) DO NOTHING;

INSERT INTO mesure (date_mesure, heure_mesure, valeur, unite, uuid_capteur)
SELECT v.date_mesure, v.heure_mesure, v.valeur, v.unite, v.uuid_capteur
FROM (VALUES
  (DATE '2026-12-20', TIME '08:00', 18.5::numeric, 'µg/m3', 'c0000000-0000-0000-0000-000000000001'::uuid),
  (DATE '2026-12-20', TIME '09:00', 21.3::numeric, 'µg/m3', 'c0000000-0000-0000-0000-000000000001'::uuid),
  (DATE '2026-12-20', TIME '08:00', 14.2::numeric, '°C',    'c0000000-0000-0000-0000-000000000002'::uuid),
  (DATE '2026-12-19', TIME '18:00', 67.0::numeric, 'dB',    'c0000000-0000-0000-0000-000000000003'::uuid),
  (DATE '2026-12-20', TIME '08:00', 24.7::numeric, 'µg/m3', 'c0000000-0000-0000-0000-000000000004'::uuid),
  (DATE '2026-12-20', TIME '08:00', 58.0::numeric, 'dB',    'c0000000-0000-0000-0000-000000000005'::uuid),
  (DATE '2026-12-20', TIME '08:00', 15.1::numeric, '°C',    'c0000000-0000-0000-0000-000000000006'::uuid),
  (DATE '2026-12-18', TIME '12:00', 31.2::numeric, 'µg/m3', 'c0000000-0000-0000-0000-000000000007'::uuid),
  (DATE '2026-12-20', TIME '08:00', 13.6::numeric, '°C',    'c0000000-0000-0000-0000-000000000008'::uuid),
  (DATE '2026-12-30', TIME '08:15', 20.4::numeric, 'µg/m3', 'c0000000-0000-0000-0000-000000000001'::uuid),
  (DATE '2026-12-30', TIME '09:00', 16.0::numeric, '°C',    'c0000000-0000-0000-0000-000000000002'::uuid),
  ((CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis')::date,
   ((CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis') - INTERVAL '2 hours')::time,
   19.4::numeric, 'µg/m3', 'c0000000-0000-0000-0000-000000000001'::uuid),
  ((CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis')::date,
   ((CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis') - INTERVAL '3 hours')::time,
   22.1::numeric, 'µg/m3', 'c0000000-0000-0000-0000-000000000004'::uuid),
  -- Périmée (> 24h) sur c0000000-...-0002 (actif mais hors fraîcheur par défaut)
  (((CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis') - INTERVAL '48 hours')::date,
   '08:00'::time, 14.2::numeric, '°C', 'c0000000-0000-0000-0000-000000000002'::uuid),
  -- Fraîche sur c0000000-...-0003 (en maintenance + intervention corrective)
  ((CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis')::date,
   ((CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis') - INTERVAL '1 hour')::time,
   65.0::numeric, 'dB', 'c0000000-0000-0000-0000-000000000003'::uuid),
  (((CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis') - INTERVAL '36 hours')::date,
   ((CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis') - INTERVAL '36 hours')::time,
   14.2::numeric, 'kWh', 'c0000000-0000-0000-0000-000000000009'::uuid),
  (((CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis') - INTERVAL '30 hours')::date,
   ((CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis') - INTERVAL '30 hours')::time,
   16.8::numeric, 'kWh', 'c0000000-0000-0000-0000-000000000009'::uuid),
  (((CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis') - INTERVAL '24 hours')::date,
   ((CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis') - INTERVAL '24 hours')::time,
   19.5::numeric, 'kWh', 'c0000000-0000-0000-0000-000000000009'::uuid),
  (((CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis') - INTERVAL '18 hours')::date,
   ((CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis') - INTERVAL '18 hours')::time,
   22.1::numeric, 'kWh', 'c0000000-0000-0000-0000-000000000009'::uuid),
  (((CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis') - INTERVAL '12 hours')::date,
   ((CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis') - INTERVAL '12 hours')::time,
   18.4::numeric, 'kWh', 'c0000000-0000-0000-0000-000000000009'::uuid),
  (((CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis') - INTERVAL '6 hours')::date,
   ((CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis') - INTERVAL '6 hours')::time,
   15.6::numeric, 'kWh', 'c0000000-0000-0000-0000-000000000009'::uuid),
  ((CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis')::date,
   ((CURRENT_TIMESTAMP AT TIME ZONE 'Africa/Tunis') - INTERVAL '2 hours')::time,
   17.3::numeric, 'kWh', 'c0000000-0000-0000-0000-000000000009'::uuid)
) AS v(date_mesure, heure_mesure, valeur, unite, uuid_capteur)
WHERE NOT EXISTS (
  SELECT 1 FROM mesure m
  WHERE m.uuid_capteur = v.uuid_capteur
    AND m.date_mesure = v.date_mesure
    AND m.heure_mesure = v.heure_mesure
);

INSERT INTO technicien (id_tech, nom, prenom, email) VALUES
  ('d0000000-0000-0000-0000-000000000001', 'Test', 'Karim', 'karim@example.com'),
  ('d0000000-0000-0000-0000-000000000002', 'Test', 'Ines', 'ines@example.com')
ON CONFLICT (id_tech) DO NOTHING;

INSERT INTO intervention (
  id_inv, date_inv, heure_inv, nature, statut, duree_min, cout, impact_co2, validation_ia, validee_le, uuid_capteur
) VALUES
  ('e0000000-0000-0000-0000-000000000001', '2026-12-21', '10:00', 'corrective', 'validee', 45, 80.00, 1.2, TRUE, '2026-12-21 11:15:00+01',
   'c0000000-0000-0000-0000-000000000003'),
  ('e0000000-0000-0000-0000-000000000002', '2026-12-22', '14:30', 'predictive', 'en_cours', 30, 45.00, 0.5, TRUE, NULL,
   'c0000000-0000-0000-0000-000000000001'),
  ('e0000000-0000-0000-0000-000000000003', CURRENT_DATE, '09:00', 'curative', 'en_cours', 60, 120.00, 2.0, FALSE, NULL,
   'c0000000-0000-0000-0000-000000000004'),
  ('e0000000-0000-0000-0000-000000000004', CURRENT_DATE, '10:30', 'predictive', 'validee', 35, 60.00, 1.7500, TRUE, NOW(),
   'c0000000-0000-0000-0000-000000000001'),
   ('e0000000-0000-0000-0000-000000000005', '2026-12-30', '08:45', 'predictive', 'en_cours', 25, 40.00, 0.9, TRUE, NULL,
   'c0000000-0000-0000-0000-000000000002')
ON CONFLICT (id_inv) DO NOTHING;


INSERT INTO citoyen (id_cit, nom, adresse, score, email, tel, id_zone) VALUES
  ('f0000000-0000-0000-0000-000000000001', 'Amine Test', 'Sahloul', 75, 'amine@example.com', NULL,
   'a0000000-0000-0000-0000-000000000002'),
  ('f0000000-0000-0000-0000-000000000002', 'Salma Test', 'Khezama', 60, 'salma@example.com', NULL,
   'a0000000-0000-0000-0000-000000000003'),
  ('f0000000-0000-0000-0000-000000000003', 'Yassine Test', 'Msaken', 82, 'yassine@example.com', NULL,
   'a0000000-0000-0000-0000-000000000004'),
  ('f0000000-0000-0000-0000-000000000004', 'Mariem Test', 'Hay Riadh', 91, 'mariem@example.com', NULL,
   'a0000000-0000-0000-0000-000000000005'),
  ('f0000000-0000-0000-0000-000000000005', 'Aziz Test', 'Hammam Sousse', 45, 'aziz@example.com', NULL,
   'a0000000-0000-0000-0000-000000000006'),
  ('f0000000-0000-0000-0000-000000000006', 'Nour Test', 'Akouda', 68, 'nour@example.com', NULL,
   'a0000000-0000-0000-0000-000000000007'),
  ('f0000000-0000-0000-0000-000000000007', 'Hela Test', 'Kalâa Kebira', 54, 'hela@example.com', NULL,
   'a0000000-0000-0000-0000-000000000008'),
  ('f0000000-0000-0000-0000-000000000008', 'Rania Ben Salah', 'Sahloul', 97, 'rania@example.com', NULL,
   'a0000000-0000-0000-0000-000000000002'),
  ('f0000000-0000-0000-0000-000000000009', 'Omar Trabelsi', 'Sousse Médina', 88, 'omar@example.com', NULL,
   'a0000000-0000-0000-0000-000000000001'),
  ('f0000000-0000-0000-0000-000000000010', 'Ines Gharbi', 'Msaken', 79, 'ines.cit@example.com', NULL,
   'a0000000-0000-0000-0000-000000000004'),
  ('f0000000-0000-0000-0000-000000000011', 'Walid Jlassi', 'Hay Riadh', 33, 'walid@example.com', NULL,
   'a0000000-0000-0000-0000-000000000005'),
  ('f0000000-0000-0000-0000-000000000012', 'Sarra Mejri', 'Khezama', 71, 'sarra@example.com', NULL,
   'a0000000-0000-0000-0000-000000000003')
ON CONFLICT (id_cit) DO NOTHING;

INSERT INTO consultation (id_cons, titre, date_cons) VALUES
  ('10000000-0000-0000-0000-000000000001', 'Pistes cyclables à Sousse', '2026-12-15'),
  ('10000000-0000-0000-0000-000000000002', 'Qualité de l''air à Sahloul', '2026-12-18'),
  ('10000000-0000-0000-0000-000000000003', 'Navettes autonomes Sousse Médina', '2026-12-22')
ON CONFLICT (id_cons) DO NOTHING;

INSERT INTO moyen_mobilite (id_moyen, nom_m) VALUES
  ('velo', 'Vélo'), ('bus', 'Bus'),
  ('marche', 'Marche'),
  ('transport_commun', 'Transport commun'),
  ('electrique', 'Électrique'),
  ('hybride', 'Hybride')
ON CONFLICT (id_moyen) DO NOTHING;

INSERT INTO certifie (type_cap, id_tech, num_certif) VALUES
  ('bruit', 'd0000000-0000-0000-0000-000000000001', 'CERT-001'),
  ('qualite_air', 'd0000000-0000-0000-0000-000000000002', 'CERT-002')
ON CONFLICT DO NOTHING;

INSERT INTO intervenir (id_inv, id_tech) VALUES
  ('e0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001'),
  ('e0000000-0000-0000-0000-000000000004', 'd0000000-0000-0000-0000-000000000002')
ON CONFLICT DO NOTHING;

INSERT INTO valider (id_inv, id_tech) VALUES
  ('e0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000002'),
  ('e0000000-0000-0000-0000-000000000004', 'd0000000-0000-0000-0000-000000000001')
ON CONFLICT DO NOTHING;

INSERT INTO participer (id_cit, id_cons) VALUES
  ('f0000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001'),
  ('f0000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001'),
  ('f0000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001'),
  ('f0000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001'),
  ('f0000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002'),
  ('f0000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000002'),
  ('f0000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000003'),
  ('f0000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000001'),
  ('f0000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000002'),
  ('f0000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000003'),
  ('f0000000-0000-0000-0000-000000000010', '10000000-0000-0000-0000-000000000001'),
  ('f0000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000002'),
  ('f0000000-0000-0000-0000-000000000012', '10000000-0000-0000-0000-000000000003')
ON CONFLICT DO NOTHING;

INSERT INTO prefere (id_cit, id_moyen) VALUES
  ('f0000000-0000-0000-0000-000000000001', 'velo'),
  ('f0000000-0000-0000-0000-000000000002', 'bus'),
  ('f0000000-0000-0000-0000-000000000003', 'bus'),
  ('f0000000-0000-0000-0000-000000000004', 'velo'),
  ('f0000000-0000-0000-0000-000000000005', 'bus'),
  ('f0000000-0000-0000-0000-000000000006', 'velo'),
  ('f0000000-0000-0000-0000-000000000007', 'bus'),
  ('f0000000-0000-0000-0000-000000000008', 'velo'),
  ('f0000000-0000-0000-0000-000000000009', 'bus'),
  ('f0000000-0000-0000-0000-000000000010', 'velo'),
  ('f0000000-0000-0000-0000-000000000011', 'bus'),
  ('f0000000-0000-0000-0000-000000000012', 'bus')
ON CONFLICT DO NOTHING;

-- Véhicules, trajets et positions
INSERT INTO vehicule (imm, type_v, energie) VALUES
  ('TEST-001', 'bus', 'hybride'),
  ('TEST-002', 'utilitaire', 'electrique')
ON CONFLICT (imm) DO NOTHING;

INSERT INTO trajet (duree_min, economie_co2, date_depart, heure_depart, imm, id_zone_depart, id_zone_arrivee)
SELECT v.duree_min, v.economie_co2, v.date_depart, v.heure_depart, v.imm, v.id_zone_depart, v.id_zone_arrivee
FROM (VALUES
  (25, 1.8::numeric, DATE '2026-12-20', TIME '07:30', 'TEST-001',
   'a0000000-0000-0000-0000-000000000002'::uuid, 'a0000000-0000-0000-0000-000000000001'::uuid),
  (15, 2.4::numeric, DATE '2026-12-20', TIME '09:15', 'TEST-002',
   'a0000000-0000-0000-0000-000000000003'::uuid, 'a0000000-0000-0000-0000-000000000002'::uuid),
  (20, 2.1::numeric, DATE '2026-12-30', TIME '08:00', 'TEST-001',
   'a0000000-0000-0000-0000-000000000002'::uuid, 'a0000000-0000-0000-0000-000000000001'::uuid)
) AS v(duree_min, economie_co2, date_depart, heure_depart, imm, id_zone_depart, id_zone_arrivee)
WHERE NOT EXISTS (
  SELECT 1 FROM trajet t
  WHERE t.imm = v.imm
    AND t.date_depart = v.date_depart
    AND t.heure_depart = v.heure_depart
);

INSERT INTO position (date_pos, heure_pos, lat, lng, vitesse, imm)
SELECT v.date_pos, v.heure_pos, v.lat, v.lng, v.vitesse, v.imm
FROM (VALUES
  (DATE '2026-12-20', TIME '07:30', 35.836000::numeric, 10.591000::numeric, 0,  'TEST-001'),
  (DATE '2026-12-20', TIME '07:40', 35.831000::numeric, 10.615000::numeric, 32, 'TEST-001'),
  (DATE '2026-12-20', TIME '09:15', 35.850000::numeric, 10.612000::numeric, 0,  'TEST-002'),
  (DATE '2026-12-20', TIME '09:22', 35.843000::numeric, 10.601000::numeric, 28, 'TEST-002')
) AS v(date_pos, heure_pos, lat, lng, vitesse, imm)
WHERE NOT EXISTS (
  SELECT 1 FROM position p
  WHERE p.imm = v.imm
    AND p.date_pos = v.date_pos
    AND p.heure_pos = v.heure_pos
);

COMMIT;