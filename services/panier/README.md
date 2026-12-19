# Service Panier

Service responsable de la gestion des paniers utilisateurs.

## Routes

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/health` | Vérification de disponibilité |
| `GET` | `/cart/:userId` | Consultation du panier |
| `DELETE` | `/cart/:userId` | Vidage du panier après commande |
| `POST` | `/cart/:userId/add` | Ajout ou incrément d’un produit |
| `DELETE` | `/cart/:userId/remove/:productId` | Retrait d’un produit |

Le panier est actuellement stocké en mémoire. Il sera possible de remplacer ce stockage par Redis lors d’une étape ultérieure.

## Contrat d’ajout

Requête :

```json
{
  "productId": 1,
  "quantity": 2
}
```

Réponse :

```json
{
  "userId": "user1",
  "items": [
    {
      "productId": 1,
      "name": "Laptop Pro 14",
      "quantity": 2,
      "unitPrice": 1299.99
    }
  ],
  "totalAmount": 2599.98
}
```

## Variables d’environnement

| Variable | Description | Valeur par défaut |
|---|---|---|
| `PORT` | Port HTTP du service | `3001` |
| `CATALOGUE_URL` | URL interne du Catalogue | `http://localhost:3000` |
| `COMMANDES_URL` | URL interne prévue pour le checkout | `http://localhost:3002` |

## Installation et lancement

```bash
cd services/panier
npm install
cp .env.example .env
npm start
```

Le service est disponible sur `http://localhost:3001`.

## Tests

Les tests utilisent un faux service Catalogue. Aucun autre service n’est nécessaire :

```bash
npm test
npm run test:coverage
```

Les scénarios testés couvrent le panier vide, l’ajout et l’incrément d’un produit, les validations, les erreurs du Catalogue et la suppression d’articles.

## Docker

Construire l’image depuis ce dossier :

```bash
docker build -t shopflow/panier:dev .
```

Lancer le service :

```bash
docker run --rm --name shopflow-panier \
  -e CATALOGUE_URL=http://host.docker.internal:3000 \
  -p 3001:3001 \
  shopflow/panier:dev
```

Le conteneur expose le port `3001` et possède un healthcheck sur `GET /health`.
