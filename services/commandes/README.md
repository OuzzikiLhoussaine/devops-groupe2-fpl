# Service Commandes

Service responsable de la création et de l’historique des commandes.

## Routes

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/health` | Vérification de disponibilité |
| `POST` | `/orders` | Création d’une commande |
| `GET` | `/orders/:userId` | Historique d’un utilisateur |

## Création d’une commande

Requête `POST /orders` :

```json
{
  "userId": "user1",
  "items": [
    {
      "productId": 1,
      "name": "Laptop Pro 14",
      "quantity": 1,
      "unitPrice": 1299.99
    }
  ],
  "totalAmount": 1299.99
}
```

Une commande valide retourne `201` avec le statut initial `pending` :

```json
{
  "orderId": 1,
  "status": "pending",
  "createdAt": "2026-01-20T09:00:00.000Z"
}
```

La création utilise une transaction PostgreSQL : la commande et ses articles sont enregistrés ensemble ou annulés ensemble.

## Tests

Les tests simulent PostgreSQL et ne nécessitent aucune base réelle :

```bash
npm test
npm run test:coverage
```

Les scénarios testés couvrent la création valide, la validation des données, le rollback d’une transaction, l’historique, l’absence de commandes et les erreurs de base de données.

## Docker

Construire l’image depuis ce dossier :

```bash
docker build -t shopflow/commandes:dev .
```

Lancer le service :

```bash
docker run --rm --name shopflow-commandes \
  -e DATABASE_URL=postgresql://shopflow:shopflow@host.docker.internal:5433/shopflow \
  -p 3002:3002 \
  shopflow/commandes:dev
```

Le conteneur expose le port `3002` et possède un healthcheck sur `GET /health`.

## Variables d’environnement

| Variable | Description | Valeur par défaut |
|---|---|---|
| `PORT` | Port HTTP du service | `3002` |
| `DATABASE_URL` | URL PostgreSQL | Voir `.env.example` |
| `DB_POOL_SIZE` | Taille maximale du pool PostgreSQL | `10` |
| `CATALOGUE_URL` | URL interne du Catalogue | `http://localhost:3000` |
| `PANIER_URL` | URL interne du Panier | `http://localhost:3001` |

## Installation et lancement

```bash
cd services/commandes
npm install
cp .env.example .env
npm start
```
