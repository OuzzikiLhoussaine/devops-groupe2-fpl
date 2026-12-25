# Contrat d’API ShopFlow

Version du contrat : `0.2.0`

Ce document décrit les échanges JSON entre le frontend et les microservices ShopFlow.

## Conventions communes

- Toutes les requêtes et réponses utilisent JSON lorsque le corps est présent ;
- les URLs publiques passent par l’Ingress avec le préfixe `/api/...` ;
- les routes internes des services ne contiennent pas le préfixe `/api` ;
- les erreurs utilisent le format `{ "error": "message" }` ;
- chaque service expose `GET /health` ;
- les prix sont des nombres décimaux positifs ;
- les quantités sont des entiers strictement positifs.

## Routage public

| Service | URL publique | URL interne | Port |
|---|---|---|---:|
| Catalogue | `/api/catalogue` | `/products` | 3000 |
| Panier | `/api/panier` | `/cart` | 3001 |
| Commandes | `/api/commandes` | `/orders` | 3002 |
| Frontend | `/` | `/` | 80 |

## Catalogue

### `GET /api/catalogue/health`

Réponse `200` :

```json
{
  "status": "ok",
  "service": "catalogue"
}
```

### `GET /api/catalogue/products`

Réponse `200` :

```json
[
  {
    "id": 1,
    "name": "Laptop Pro 14",
    "price": 1299.99,
    "description": "Ordinateur portable professionnel léger et puissant.",
    "stock": 12,
    "createdAt": "2026-01-15T10:00:00.000Z"
  }
]
```

Une liste vide retourne `200` avec `[]`.

### `GET /api/catalogue/products/:id`

- `200` : produit trouvé ;
- `404` : produit inexistant ou identifiant invalide ;
- `500` : erreur de base de données.

## Panier

### `GET /api/panier/health`

Réponse `200` :

```json
{
  "status": "ok",
  "service": "panier"
}
```

### `GET /api/panier/cart/:userId`

Réponse `200` :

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

Un panier vide retourne `200` avec `items: []` et `totalAmount: 0`.

### `DELETE /api/panier/cart/:userId`

Vide le panier après la création réussie d’une commande.

Réponse `200` :

```json
{
  "userId": "user1",
  "items": [],
  "totalAmount": 0
}
```

### `POST /api/panier/cart/:userId/add`

Requête :

```json
{
  "productId": 1,
  "quantity": 2
}
```

La quantité est `1` par défaut si elle n’est pas fournie. Si le produit existe déjà, la quantité est incrémentée.

Réponses :

- `200` : panier mis à jour ;
- `400` : données invalides ;
- `404` : produit absent du Catalogue ;
- `502` : Catalogue indisponible.

### `DELETE /api/panier/cart/:userId/remove/:productId`

Réponses :

- `200` : panier mis à jour ;
- `404` : produit absent du panier.

## Commandes

### `GET /api/commandes/health`

Réponse `200` :

```json
{
  "status": "ok",
  "service": "commandes"
}
```

### `POST /api/commandes/orders`

Requête envoyée par le Panier ou le frontend :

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

Réponse `201` :

```json
{
  "orderId": 1,
  "status": "pending",
  "createdAt": "2026-01-20T09:00:00.000Z"
}
```

Réponses d’erreur :

- `400` : données manquantes ou invalides ;
- `500` : erreur de base de données.

### `GET /api/commandes/orders/:userId`

Réponse `200` :

```json
[
  {
    "orderId": 1,
    "items": [
      {
        "productId": 1,
        "name": "Laptop Pro 14",
        "quantity": 2,
        "unitPrice": 1299.99
      }
    ],
    "totalAmount": 2599.98,
    "status": "pending",
    "createdAt": "2026-01-20T09:00:00.000Z"
  }
]
```

Réponses :

- `200` : historique trouvé ;
- `404` : aucune commande pour cet utilisateur ;
- `500` : erreur de base de données.

Statuts de commande autorisés :

```text
pending, confirmed, shipped, delivered, cancelled
```

## Flux de commande

```text
Frontend
   │
   ├── GET /api/panier/cart/:userId
   │
   └── POST /api/commandes/orders
          │
          ▼
       Commandes
          │
          ▼
      PostgreSQL
```

Les contrats doivent être mis à jour avec une nouvelle version avant toute modification incompatible.
