# SMART CITY ANALYTICS PLATFORM

Plateforme intelligente de gestion, d'analyse et de visualisation des données urbaines en temps réel, conçue dans le cadre de l'initiative **« Neo-Sousse 2030 »** et basée sur un modèle relationnel normalisé (**1FN → BCNF**) sous **PostgreSQL**, avec une API **Spring Boot** et une interface de visualisation **Streamlit**[cite: 11, 12].

## Contexte & Enjeux (Neo-Sousse 2030)

Face à la croissance démographique et aux défis environnementaux, la métropole **Neo-Sousse 2030** s'est engagée dans une transformation digitale visant à optimiser la gestion des ressources urbaines grâce aux technologies émergentes[cite: 12].

Cette plateforme répond à trois objectifs majeurs :
- **Améliorer la qualité de vie des citoyens** grâce à un suivi continu des services urbains[cite: 12].
- **Réduire l'empreinte écologique** (suivi de la qualité de l'air, du trafic, de l'énergie, des déchets et de l'éclairage)[cite: 12].
- **Optimiser les coûts opérationnels des services municipaux** via la centralisation et la maintenance prédictive/ciblée des équipements[cite: 12].

## Périmètre fonctionnel

- **Gestion des capteurs intelligents** : identification unique par `UUID`, typologie (*qualité de l'air, trafic, énergie, déchets, éclairage*), localisation géographique et statut (*actif, en maintenance, hors service*)[cite: 12].
- **Collecte et analyse des mesures** : relevés temporels rattachés aux capteurs et aux zones urbaines de Sousse.
- **Citoyens & mobilité urbaine** : préférences de transport, véhicules et trajets.
- **Maintenance & interventions** : suivi des techniciens, certifications, planification et validation des interventions.

## Stack technique

- **Base de données** : PostgreSQL (modèle normalisé 1FN → BCNF, contraintes d'intégrité, clés `UUID`)[cite: 11, 12]
- **Backend** : Java / Spring Boot (API REST)[cite: 11]
- **Frontend** : Python / Streamlit (Dashboard & Analytics)[cite: 11]

## Structure du dépôt

- `sql/` : scripts DDL (`01_schema.sql`), données de test (`02_seed_minimal.sql`), requêtes/vues et sécurité[cite: 11].
- `backend/` : projet Spring Boot (API REST connectée à PostgreSQL)[cite: 11].
- `frontend/` : application Streamlit (tableaux de bord et visualisation des données)[cite: 11].
