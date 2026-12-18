# Frontend ShopSmart

Interface web statique de la plateforme ShopSmart.

L’identité visuelle publique du site est **ShopSmart**. Le nom technique du projet et des images Docker reste `shopflow` pour conserver la compatibilité avec Docker Compose, Kubernetes et Jenkins.

## Pages

| Page | Fichier | Fonction |
|---|---|---|
| Catalogue | `html/index.html` | Liste des produits et ajout au panier |
| Panier | `html/cart.html` | Articles, total et passage de commande |
| Commandes | `html/history.html` | Historique et statut des commandes |

## Catalogue visuel

Le catalogue contient six produits avec des photos réalistes locales dans `html/images/` :

- Laptop Pro 14 ;
- Casque audio Nova ;
- Hub USB-C ;
- Montre connectée Pulse ;
- Sac à dos Urban ;
- Clavier mécanique Air.

Les photos sont téléchargées localement, versionnées avec le frontend et ne dépendent d’aucun service d’images au runtime. Elles proviennent d’Unsplash et leurs URLs sources sont documentées dans [`ATTRIBUTIONS.md`](ATTRIBUTIONS.md).

La version ShopSmart a été vérifiée sur Minikube avec six produits visibles via l’Ingress.

## API utilisées

Les appels utilisent des URLs relatives pour fonctionner derrière l’Ingress Kubernetes :

```text
/api/catalogue/products
/api/panier/cart/user1
/api/commandes/orders
/api/commandes/orders/user1
```

L’identifiant `user1` est temporaire, en attendant l’authentification.

## Test local

```bash
cd frontend/html
python3 -m http.server 8080
```

Ouvrir ensuite :

```text
http://localhost:8080/index.html
http://localhost:8080/cart.html
http://localhost:8080/history.html
```

Le serveur Python permet de vérifier l’interface et la navigation. L’intégration réelle des URLs `/api/...` nécessite l’Ingress ou un proxy inverse local.

## Docker

Construire l’image depuis le dossier racine du projet :

```bash
docker build -t shopflow/frontend:dev ./frontend
```

Lancer le frontend :

```bash
docker run --rm --name shopflow-frontend -p 8080:80 shopflow/frontend:dev
```

Ouvrir ensuite :

```text
http://localhost:8080/index.html
```

L’image utilise Nginx Alpine et possède un healthcheck HTTP.
