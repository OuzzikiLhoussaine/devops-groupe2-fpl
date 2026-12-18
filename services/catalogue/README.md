# Service Catalogue

Service responsable du catalogue produits et de la disponibilité du stock.

## Routes

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/health` | Vérification de disponibilité |
| `GET` | `/products` | Liste complète des produits |
| `GET` | `/products/:id` | Détail d’un produit |

Les produits retournés utilisent `createdAt` dans la réponse JSON, même si la colonne PostgreSQL s’appelle `created_at`.

## Installation

```bash
cd services/catalogue
npm install
cp .env.example .env
```

## Variables d’environnement

| Variable | Description | Valeur par défaut |
|---|---|---|
| `PORT` | Port HTTP du service | `3000` |
| `DATABASE_URL` | URL PostgreSQL | Voir `.env.example` |
| `DB_POOL_SIZE` | Taille maximale du pool PostgreSQL | `10` |

## Base de données locale

```bash
docker run --name shopflow-postgres \
  -e POSTGRES_DB=shopflow \
  -e POSTGRES_USER=shopflow \
  -e POSTGRES_PASSWORD=shopflow \
  -p 5433:5432 \
  -d postgres:16-alpine
```

Initialiser le schéma et les données :

```bash
docker exec -i shopflow-postgres psql -U shopflow -d shopflow < db/schema.sql
docker exec -i shopflow-postgres psql -U shopflow -d shopflow < db/seed.sql
```

## Lancement

```bash
npm start
```

En développement :

```bash
npm run dev
```

## Docker

Construire l’image depuis ce dossier :

```bash
docker build -t shopflow/catalogue:dev .
```

Lancer le service :

```bash
docker run --rm --name shopflow-catalogue \
  -e DATABASE_URL=postgresql://shopflow:shopflow@host.docker.internal:5433/shopflow \
  -p 3000:3000 \
  shopflow/catalogue:dev
```

Le conteneur expose le port `3000` et possède un healthcheck sur :

```text
GET /health
```
