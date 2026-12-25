# SMART CITY ANALYTICS PLATFORM

Plateforme d'analyse Smart City basée sur un modèle relationnel normalisé (1FN → BCNF) sous **PostgreSQL**, avec une API **Spring Boot** et une interface de visualisation **Streamlit**.

## Stack technique
- **Base de données** : PostgreSQL
- **Backend** : Java / Spring Boot (API REST)
- **Frontend** : Python / Streamlit (Dashboard & Analytics)

## Structure du dépôt
- `sql/` : scripts DDL (`01_schema.sql`), données de test (`02_seed_minimal.sql`), requêtes/vues et sécurité.
- `backend/` : projet Spring Boot (API REST connectée à PostgreSQL).
- `frontend/` : application Streamlit (tableaux de bord et visualisation des données).
