# Changelog

Toutes les modifications importantes du projet ShopFlow sont documentées dans ce fichier.

Le projet suit le versioning sémantique :

```text
MAJEURE.MINEURE.CORRECTIF
```

- **MAJEURE** : changement incompatible ;
- **MINEURE** : nouvelle fonctionnalité compatible ;
- **CORRECTIF** : correction compatible.

## [1.1.0] — 2026-11-15

### Ajouté

- pipelines Jenkins **indépendants par microservice** :
  `shopflow-catalogue`, `shopflow-panier`, `shopflow-commandes`
  (`ci/jenkins/pipelines/<service>/Jenkinsfile`), chacun avec son propre
  cycle de versions et un déploiement limité à son Deployment Kubernetes ;
- paramètre `SERVICE_VERSION` sur chaque pipeline indépendant pour publier
  une version explicite d'un microservice (ex : `v2`) sans toucher aux
  autres ;
- script `scripts/create-jenkins-jobs.sh` : création/mise à jour des trois
  jobs via l'API REST (crumb CSRF lié à la session, credential GitHub
  configuré) ;
- justification du choix de la **base PostgreSQL partagée** dans la
  documentation (données faiblement couplées, tables distinctes par
  service, évolution vers une base par service) ;
- captures d'écran du scénario d'alerte Nagios : bascule **CRITICAL**
  (socket timeout) avec notification, puis retour automatique à **OK** ;
- captures des pipelines indépendants (build Catalogue `v2` SUCCESS,
  dashboard des 4 jobs) et des pods déployés en `v2`.

### Déployé

- images publiées et déployées via les pipelines indépendants :
  `ouzziki/catalogue:v2`, `ouzziki/panier:v2`, `ouzziki/commandes:v2`
  (les pods frontend et PostgreSQL n'ont pas été recréés).

## [Non publié]

### À venir

- authentification utilisateur ;
- remplacement éventuel du stockage mémoire du Panier par Redis.

## [1.0.0] — 2026-11-15

### Version finale

- rapport final complet avec 18 captures d'écran (`docs/final-report.md`, devenu README) ;
- diagrammes d'architecture vectoriels (monorepo + architecture logique) ;
- pipeline Jenkins build #8 : tests, build, publication Docker Hub, déploiement Kubernetes ;
- déploiement Minikube validé (pods, deployments, services, Ingress) ;
- supervision Nagios des quatre composants ShopSmart (HTTP 200 sur `/health`) ;
- identité visuelle ShopSmart : logo, palette bleu nuit/violet, prix en MAD ;
- catalogue dynamique : recherche instantanée, tri, fiche produit détaillée ;
- panier vidé automatiquement après commande, confirmation par toast ;
- photo réaliste du Hub USB-C mise à jour ;
- gouvernance : protection de `main`, workflow `feature/*` → `dev` → `main` ;
- releases `v0.1.0` → `v0.2.4` consolidées dans la version 1.0.0.

## [0.2.4] — 2026-11-15

### Ajouté

- nouvelle identité visuelle frontend **ShopSmart** ;
- six produits dans le catalogue ;
- illustrations SVG locales pour chaque produit ;
- cartes produits avec images, zoom au survol et texte alternatif ;
- validation de la nouvelle interface via Docker et Minikube ;
- validation des six produits via l’Ingress Kubernetes.

## [0.2.3] — 2026-11-15

### Ajouté

- image Jenkins avec Node.js, npm, Docker, Docker Compose et kubectl ;
- accès Jenkins au socket Docker ;
- accès Jenkins au cluster Minikube ;
- validation du pipeline complet jusqu’au déploiement Kubernetes ;
- publication des images Docker Hub depuis Jenkins ;
- validation des rollouts Catalogue, Panier, Commandes et Frontend ;
- validation du paramètre `IMAGE_NAMESPACE`.

## [0.2.2] — 2026-11-15

### Ajouté

- intégration de Nagios avec Docker Compose ;
- surveillance HTTP des quatre composants ;
- configuration des contacts et notifications ;
- variables d’environnement pour le compte administrateur Nagios ;
- procédure de test d’un service indisponible et de son rétablissement.

## [0.2.1] — 2026-11-15

### Ajouté

- contrat d’API complet versionné `0.2.0` ;
- workflow Git documenté avec les branches `dev` et `feature/*` ;
- guide de contribution et checklist Pull Request ;
- intégration du contrat d’API dans `main` via Pull Request #1.

## [0.2.0] — 2026-11-15

### Ajouté

- démarrage et configuration du cluster Minikube avec le driver Docker ;
- activation de l’Ingress et du metrics-server ;
- validation des Deployments et Services Kubernetes ;
- validation des routes Ingress du Catalogue, du Panier, des Commandes et du Frontend ;
- procédure de test avec `kubectl port-forward` lorsque `minikube tunnel` n’est pas disponible ;
- documentation de sécurité des dépendances.

## [0.1.0] — 2026-11-15

### Ajouté

- structure monorepo ShopFlow ;
- API Catalogue avec PostgreSQL ;
- API Panier avec communication vers le Catalogue ;
- API Commandes avec transactions PostgreSQL ;
- frontend responsive Catalogue, Panier et Commandes ;
- tests Jest/Supertest des trois services ;
- images Docker multi-stage ;
- environnement Docker Compose complet ;
- manifests Kubernetes et Ingress ;
- scripts de déploiement et de suppression Kubernetes ;
- pipeline Jenkins monorepo ;
- configuration Nagios et checks HTTP ;
- documentation d’architecture et contrats d’API.

[Non publié]: https://github.com/OuzzikiLhoussaine/pr-ouzziki-devOps2/compare/v0.2.4...HEAD
[0.2.4]: https://github.com/OuzzikiLhoussaine/pr-ouzziki-devOps2/releases/tag/v0.2.4
[0.2.3]: https://github.com/OuzzikiLhoussaine/pr-ouzziki-devOps2/releases/tag/v0.2.3
[0.2.2]: https://github.com/OuzzikiLhoussaine/pr-ouzziki-devOps2/releases/tag/v0.2.2
[0.2.1]: https://github.com/OuzzikiLhoussaine/pr-ouzziki-devOps2/releases/tag/v0.2.1
[0.2.0]: https://github.com/OuzzikiLhoussaine/pr-ouzziki-devOps2/releases/tag/v0.2.0
[0.1.0]: https://github.com/OuzzikiLhoussaine/pr-ouzziki-devOps2/releases/tag/v0.1.0
