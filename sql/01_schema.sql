BEGIN;
-- Extension nécessaire pour la génération automatique d'UUID
CREATE EXTENSION IF NOT EXISTS "pgcrypto";



CREATE TABLE zone (
    id_zone        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nom_zone       VARCHAR(120) NOT NULL UNIQUE
);

CREATE TABLE proprietaire (
    id_prop    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nom        VARCHAR(100) NOT NULL,
    type_prop  VARCHAR(50)  NOT NULL
               CHECK (type_prop IN ('public', 'prive', 'partenaire')),
    email      VARCHAR(150) UNIQUE,
    telephone  VARCHAR(30),
    address    VARCHAR(200)
);

CREATE TABLE type_capteur (
    type_cap VARCHAR(60) PRIMARY KEY
);

CREATE TABLE capteur(
    uuid_capteur UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    statut VARCHAR(30) NOT NULL DEFAULT 'actif'
            CHECK( statut IN ('actif', 'maintenance', 'hors_ligne', 'retire')),
    lng NUMERIC(9, 6) NOT NULL CHECK (lng BETWEEN -180 AND 180),
    lat NUMERIC(9, 6) NOT NULL CHECK (lat BETWEEN -90 AND 90),
    date_inst DATE NOT NULL,
    id_prop UUID NOT NULL REFERENCES proprietaire(id_prop) ON DELETE RESTRICT,
    type_cap VARCHAR(60)  NOT NULL REFERENCES type_capteur(type_cap) ON DELETE RESTRICT,
    id_zone   UUID       NOT NULL REFERENCES zone(id_zone) ON DELETE RESTRICT
);

CREATE TABLE mesure (
    id_mesure    UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
    date_mesure  DATE           NOT NULL,
    heure_mesure TIME           NOT NULL,
    valeur       NUMERIC(12, 4) NOT NULL,
    unite        VARCHAR(30)    NOT NULL,
    uuid_capteur UUID           NOT NULL REFERENCES capteur(uuid_capteur) ON DELETE CASCADE
);

CREATE TABLE technicien (
    id_tech UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nom     VARCHAR(100) NOT NULL,
    prenom  VARCHAR(100) NOT NULL,
    email   VARCHAR(150) NOT NULL UNIQUE
);
CREATE TABLE moyen_mobilite (
    id_moyen VARCHAR(40)  PRIMARY KEY,
    nom_m    VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE intervention (
    id_inv         UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
    uuid_capteur   UUID           NOT NULL REFERENCES capteur(uuid_capteur) ON DELETE RESTRICT,
    date_inv       DATE           NOT NULL,
    heure_inv      TIME           NOT NULL,
    nature         VARCHAR(20)    NOT NULL
        CHECK (nature IN ('predictive', 'corrective', 'curative')),
    statut         VARCHAR(20)    NOT NULL DEFAULT 'en_cours'
        CHECK (statut IN ('planifiee', 'en_cours', 'validee', 'annulee')),
    duree_min      INTEGER        NOT NULL CHECK (duree_min > 0),
    cout           NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (cout >= 0),
    impact_co2     NUMERIC(12, 4) NOT NULL DEFAULT 0,
    validation_ia  BOOLEAN        NOT NULL DEFAULT FALSE,
    validee_le     TIMESTAMPTZ,
    created_at     TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    CHECK (statut <> 'validee' OR validee_le IS NOT NULL)
);

CREATE TABLE citoyen (
    id_cit  UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    nom     VARCHAR(120)  NOT NULL,
    adresse VARCHAR(200),
    score   NUMERIC(8, 2) NOT NULL DEFAULT 0,
    email   VARCHAR(150)  NOT NULL UNIQUE,
    tel     VARCHAR(30),
    id_zone UUID          REFERENCES zone(id_zone) ON DELETE SET NULL
);

CREATE TABLE consultation (
    id_cons   UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    titre     VARCHAR(180) NOT NULL,
    date_cons DATE         NOT NULL
);

CREATE TABLE vehicule (
    imm     VARCHAR(30) PRIMARY KEY,
    type_v  VARCHAR(50) NOT NULL,
    energie VARCHAR(30) NOT NULL
            CHECK (energie IN ('electrique', 'hybride', 'thermique', 'hydrogene'))
);

CREATE TABLE trajet (
    id_trajet       UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    duree_min       INTEGER       NOT NULL CHECK (duree_min > 0),
    economie_co2    NUMERIC(10, 4) NOT NULL DEFAULT 0,
    date_depart     DATE          NOT NULL,
    heure_depart    TIME          NOT NULL,
    imm             VARCHAR(30)   NOT NULL REFERENCES vehicule(imm) ON DELETE RESTRICT,
    id_zone_depart  UUID          REFERENCES zone(id_zone) ON DELETE SET NULL,
    id_zone_arrivee UUID          REFERENCES zone(id_zone) ON DELETE SET NULL
);

CREATE TABLE position (
    id_pos     UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    date_pos   DATE          NOT NULL,
    heure_pos  TIME          NOT NULL,
    lat        NUMERIC(9, 6) NOT NULL CHECK (lat BETWEEN -90 AND 90),
    lng        NUMERIC(9, 6) NOT NULL CHECK (lng BETWEEN -180 AND 180),
    vitesse    NUMERIC(6, 2) NOT NULL DEFAULT 0 CHECK (vitesse >= 0),
    imm        VARCHAR(30)   NOT NULL REFERENCES vehicule(imm) ON DELETE CASCADE
);

CREATE TABLE certifie (
    type_cap   VARCHAR(60) NOT NULL REFERENCES type_capteur(type_cap) ON DELETE CASCADE,
    id_tech    UUID        NOT NULL REFERENCES technicien(id_tech) ON DELETE CASCADE,
    num_certif VARCHAR(80) NOT NULL UNIQUE,
    PRIMARY KEY (type_cap, id_tech)
);

CREATE TABLE intervenir (
    id_inv  UUID NOT NULL REFERENCES intervention(id_inv) ON DELETE CASCADE,
    id_tech UUID NOT NULL REFERENCES technicien(id_tech) ON DELETE CASCADE,
    PRIMARY KEY (id_inv, id_tech)
);

CREATE TABLE valider (
    id_inv  UUID NOT NULL REFERENCES intervention(id_inv) ON DELETE CASCADE,
    id_tech UUID NOT NULL REFERENCES technicien(id_tech) ON DELETE CASCADE,
    PRIMARY KEY (id_inv, id_tech)
);

CREATE TABLE participer (
    id_cit  UUID NOT NULL REFERENCES citoyen(id_cit) ON DELETE CASCADE,
    id_cons UUID NOT NULL REFERENCES consultation(id_cons) ON DELETE CASCADE,
    PRIMARY KEY (id_cit, id_cons)
);

CREATE TABLE prefere (
    id_cit   UUID        NOT NULL REFERENCES citoyen(id_cit) ON DELETE CASCADE,
    id_moyen VARCHAR(40) NOT NULL REFERENCES moyen_mobilite(id_moyen) ON DELETE CASCADE,
    PRIMARY KEY (id_cit, id_moyen)
);

CREATE INDEX idx_capteur_zone       ON capteur(id_zone);
CREATE INDEX idx_mesure_cap_date    ON mesure(uuid_capteur, date_mesure DESC);
CREATE INDEX idx_intervention_cap   ON intervention(uuid_capteur);
CREATE INDEX idx_trajet_imm_date    ON trajet(imm, date_depart DESC);
CREATE INDEX idx_position_imm_date  ON position(imm, date_pos DESC);
CREATE INDEX idx_capteur_zone_statut       ON capteur(id_zone, statut);
CREATE INDEX idx_mesure_date_cap           ON mesure(date_mesure DESC, uuid_capteur, valeur DESC);
CREATE INDEX idx_intervention_date_nature  ON intervention(date_inv DESC, nature);
CREATE INDEX idx_citoyen_score             ON citoyen(score DESC);
CREATE INDEX idx_trajet_co2                ON trajet(economie_co2 DESC);
CREATE INDEX idx_intervention_capteur_date
    ON intervention (uuid_capteur, date_inv DESC, heure_inv DESC);

CREATE INDEX idx_intervention_statut
    ON intervention (statut);

COMMIT;