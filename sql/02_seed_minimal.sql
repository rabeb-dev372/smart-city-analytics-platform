-- Jeu de données minimal (fictif) pour Sousse
-- À exécuter une seule fois, après le script de création du schéma
BEGIN;

INSERT INTO zone (id_zone, nom_zone) VALUES
  ('a0000000-0000-0000-0000-000000000001', 'Sousse Médina'),
  ('a0000000-0000-0000-0000-000000000002', 'Sahloul'),
  ('a0000000-0000-0000-0000-000000000003', 'Khezama');

INSERT INTO proprietaire (id_prop, nom, type_prop, email, telephone, address) VALUES
  ('b0000000-0000-0000-0000-000000000001', 'Municipalité de Sousse', 'public', 'municipalite@example.com', NULL, 'Sousse'),
  ('b0000000-0000-0000-0000-000000000002', 'Société Exemple', 'prive', 'societe@example.com', NULL, 'Sahloul, Sousse');

INSERT INTO type_capteur (type_cap) VALUES
  ('qualite_air'), ('temperature'), ('bruit');

INSERT INTO capteur (uuid_capteur, statut, lng, lat, date_inst, id_prop, type_cap, id_zone) VALUES
  ('c0000000-0000-0000-0000-000000000001', 'actif', 10.640800, 35.825600, '2026-01-15',
   'b0000000-0000-0000-0000-000000000001', 'qualite_air', 'a0000000-0000-0000-0000-000000000001'),
  ('c0000000-0000-0000-0000-000000000002', 'actif', 10.591000, 35.836000, '2026-02-10',
   'b0000000-0000-0000-0000-000000000001', 'temperature', 'a0000000-0000-0000-0000-000000000002'),
  ('c0000000-0000-0000-0000-000000000003', 'maintenance', 10.612000, 35.850000, '2026-03-05',
   'b0000000-0000-0000-0000-000000000002', 'bruit', 'a0000000-0000-0000-0000-000000000003');

INSERT INTO mesure (date_mesure, heure_mesure, valeur, unite, uuid_capteur) VALUES
  ('2026-12-20', '08:00', 18.5, 'µg/m3', 'c0000000-0000-0000-0000-000000000001'),
  ('2026-12-20', '09:00', 21.3, 'µg/m3', 'c0000000-0000-0000-0000-000000000001'),
  ('2026-12-20', '08:00', 14.2, '°C',    'c0000000-0000-0000-0000-000000000002'),
  ('2026-12-19', '18:00', 67.0, 'dB',    'c0000000-0000-0000-0000-000000000003');

INSERT INTO technicien (id_tech, nom, prenom, email) VALUES
  ('d0000000-0000-0000-0000-000000000001', 'Test', 'Karim', 'karim@example.com'),
  ('d0000000-0000-0000-0000-000000000002', 'Test', 'Ines', 'ines@example.com');

INSERT INTO intervention (id_inv, date_inv, heure_inv, nature, duree_min, cout, impact_co2, validation_ia, uuid_capteur) VALUES
  ('e0000000-0000-0000-0000-000000000001', '2026-12-21', '10:00', 'corrective', 45, 80.00, 1.2, TRUE,
   'c0000000-0000-0000-0000-000000000003');

INSERT INTO citoyen (id_cit, nom, adresse, score, email, tel, id_zone) VALUES
  ('f0000000-0000-0000-0000-000000000001', 'Amine Test', 'Sahloul', 75, 'amine@example.com', NULL,
   'a0000000-0000-0000-0000-000000000002'),
  ('f0000000-0000-0000-0000-000000000002', 'Salma Test', 'Khezama', 60, 'salma@example.com', NULL,
   'a0000000-0000-0000-0000-000000000003');

INSERT INTO consultation (id_cons, titre, date_cons) VALUES
  ('10000000-0000-0000-0000-000000000001', 'Pistes cyclables à Sousse', '2026-12-15');

INSERT INTO moyen_mobilite (id_moyen, nom_m) VALUES
  ('velo', 'Vélo'), ('bus', 'Bus');

-- Tables associatives
INSERT INTO certifie (type_cap, id_tech, num_certif) VALUES
  ('bruit', 'd0000000-0000-0000-0000-000000000001', 'CERT-001'),
  ('qualite_air', 'd0000000-0000-0000-0000-000000000002', 'CERT-002');

INSERT INTO intervenir (id_inv, id_tech) VALUES
  ('e0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001');

INSERT INTO valider (id_inv, id_tech) VALUES
  ('e0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000002');

INSERT INTO participer (id_cit, id_cons) VALUES
  ('f0000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001'),
  ('f0000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001');

INSERT INTO prefere (id_cit, id_moyen) VALUES
  ('f0000000-0000-0000-0000-000000000001', 'velo'),
  ('f0000000-0000-0000-0000-000000000002', 'bus');

-- Véhicules, trajets et positions
INSERT INTO vehicule (imm, type_v, energie) VALUES
  ('TEST-001', 'bus', 'hybride'),
  ('TEST-002', 'utilitaire', 'electrique');

INSERT INTO trajet (duree_min, economie_co2, date_depart, heure_depart, imm, id_zone_depart, id_zone_arrivee) VALUES
  (25, 1.8, '2026-12-20', '07:30', 'TEST-001',
   'a0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001'),
  (15, 2.4, '2026-12-20', '09:15', 'TEST-002',
   'a0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000002');

INSERT INTO position (date_pos, heure_pos, lat, lng, vitesse, imm) VALUES
  ('2026-12-20', '07:30', 35.836000, 10.591000, 0,  'TEST-001'),
  ('2026-12-20', '07:40', 35.831000, 10.615000, 32, 'TEST-001'),
  ('2026-12-20', '09:15', 35.850000, 10.612000, 0,  'TEST-002'),
  ('2026-12-20', '09:22', 35.843000, 10.601000, 28, 'TEST-002');

COMMIT;