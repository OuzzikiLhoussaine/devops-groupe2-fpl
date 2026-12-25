# Rapport final — ShopFlow / ShopSmart

**Projet :** Plateforme e-commerce microservices avec chaîne DevOps complète
**Auteur :** Ouzziki Lhoussaine
**Cours :** DevOps II
**Dépôt :** https://github.com/OuzzikiLhoussaine/devops-groupe2-fpl
**Version livrée :** `v1.1.0` (releases `v0.1.0` → `v1.1.0`)
**Date :** Novembre 2026

---

## Sommaire

1. [Introduction](#1-introduction)
2. [Architecture du projet](#2-architecture-du-projet)
3. [Stack technique](#3-stack-technique)
4. [Concepts et pratiques mis en œuvre](#4-concepts-et-pratiques-mis-en-œuvre)
5. [Frontend ShopSmart](#5-frontend-shopsmart)
6. [Tests unitaires](#6-tests-unitaires)
7. [Docker Compose — environnement local](#7-docker-compose--environnement-local)
8. [CI/CD — Jenkins](#8-cicd--jenkins)
9. [Publication Docker Hub](#9-publication-docker-hub)
10. [Déploiement Kubernetes](#10-déploiement-kubernetes)
11. [Supervision — Nagios](#11-supervision--nagios)
12. [Gestion des versions](#12-gestion-des-versions)
13. [Gouvernance du dépôt](#13-gouvernance-du-dépôt)
14. [Sécurité](#14-sécurité)
15. [Conclusion et perspectives](#15-conclusion-et-perspectives)

---

## 1. Introduction

Ce projet consiste à construire une plateforme e-commerce complète basée sur une
architecture **microservices**, puis à l'équiper d'une chaîne DevOps
professionnelle couvrant l'ensemble du cycle de vie applicatif :

- **développement** : trois services backend indépendants + un frontend web ;
- **tests** : suite de tests unitaires automatisés ;
- **conteneurisation** : images Docker multi-stage légères ;
- **orchestration** : déploiement Kubernetes avec Ingress ;
- **intégration / déploiement continus** : pipeline Jenkins ;
- **supervision** : contrôle de santé des services avec Nagios ;
- **gestion des versions** : versioning sémantique avec tags et GitHub Releases ;
- **gouvernance** : protection de la branche `main` et workflow par Pull Request.

La marque commerciale du site est **ShopSmart** ; le nom technique
(`shopflow`) est conservé pour les images Docker, le namespace Kubernetes et le
pipeline Jenkins.

La démarche suit la progression de la chaîne conteneur → orchestrateur →
supervision : d'abord encapsuler chaque brique dans un conteneur, puis
orchestrer l'ensemble sur Kubernetes, et enfin superviser les services en
production.

---

## 2. Architecture du projet

Le projet est organisé en **monorepo** :

![Architecture du monorepo](docs/images/monorepo-structure.svg)

### Architecture logique

![Architecture logique](docs/images/logical-architecture.svg)

Chaque service expose un endpoint `/health` utilisé par la supervision et les
tests de conteneur.

### Choix de la base de données

La plateforme utilise une **base PostgreSQL partagée** entre le Catalogue et
les Commandes. Ce choix est justifié à l'échelle du mini-projet :

- les données sont **faiblement couplées** : le catalogue lit et écrit dans
  les tables `products`, les commandes dans les tables `orders` ; aucune
  jointure ni transaction ne traverse les deux domaines ;
- un seul service de données réduit la charge opérationnelle (sauvegardes,
  supervision, secrets) tout en restant fidèle à l'esprit microservices :
  chaque service interagit avec ses **propres tables** via sa propre couche
  d'accès ;
- l'évolution naturelle est une **base par service** : il suffirait de
  dupliquer le StatefulSet et de rediriger chaque connexion vers sa propre
  instance, sans changer la logique métier ;
- le Panier reste **sans base de données** (état mémoire), ce qui correspond
  à sa nature éphémère et n'impose aucune persistance partagée.

---

## 3. Stack technique

| Domaine | Choix technique |
|---|---|
| Backend | Node.js + Express |
| Base de données | PostgreSQL 16 |
| Frontend | HTML / CSS / JavaScript (Nginx 1.27 Alpine) |
| Tests | Jest + Supertest |
| Conteneurs | Docker multi-stage, images Alpine |
| Orchestration | Kubernetes (Minikube), nginx Ingress |
| CI/CD | Jenkins (image personnalisée outillée) |
| Supervision | Nagios Core |
| Versioning | Git, versioning sémantique, GitHub Releases |
| Registre | Docker Hub (`ouzziki`) |

---

## 4. Concepts et pratiques mis en œuvre

Le projet couvre la chaîne complète — de la conteneurisation d'une application
isolée jusqu'à la supervision de son orchestration :

| Pratique | Mise en œuvre dans le projet |
|---|---|
| Conteneurs vs virtualisation | chaque brique de la plateforme s'exécute dans un conteneur Docker partageant le noyau de l'hôte — aucune machine virtuelle nécessaire |
| Dockerfile de production | 4 Dockerfiles multi-stage sur bases Alpine (3 services + frontend) |
| Healthcheck | instruction `HEALTHCHECK` dans les 4 Dockerfiles et `healthcheck:` dans Compose, contrôles sur `/health` ; états `starting / healthy / unhealthy` visibles dans `docker ps` |
| Réseau et volumes | réseau Compose dédié `shopflow` ; volumes et montages de seed SQL en lecture seule |
| Registre d'images | publication des 4 images sur Docker Hub via le pipeline |
| Compose multi-services | ordre de démarrage garanti avec `condition: service_healthy` |
| Cluster Kubernetes | Minikube, namespace `shopflow` : pods, Deployments, Services, Ingress |
| Approche déclarative | manifests YAML appliqués par `kubectl apply`, vérifiés par `kubectl rollout status` |
| ConfigMap | `shopflow-config` (URLs internes des services) + seed SQL des produits |
| Secret | `shopflow-secrets` (identifiants PostgreSQL) |
| Diagnostic | `kubectl get / describe / logs`, `port-forward` pour tester les routes Ingress |
| Supervision | objets hôtes, services, contacts et commandes Nagios ; plugin `check_http` ; états `OK / WARNING / CRITICAL` ; notifications configurées |

---

## 5. Frontend ShopSmart

Le frontend est un site statique servi par Nginx, qui consomme les trois APIs
via un routage `/api/*`. Il comprend trois pages : **Catalogue**, **Panier**
et **Commandes**.

### 4.1 Page Catalogue

La page d'accueil présente les six produits avec de vraies photographies, des
prix en **MAD**, le stock disponible et le logo de la marque.

![Catalogue ShopSmart](docs/screenshots/01-shopsmart-catalogue.png)

### 4.2 Fiche produit détaillée

Un clic sur une carte produit ouvre une fenêtre de détail : photo, description,
prix en MAD, stock et bouton d'ajout au panier. La fenêtre se ferme avec le
bouton `×`, la touche `Échap` ou un clic à l'extérieur.

![Détail produit](docs/screenshots/02-detail-produit.png)

### 4.3 Recherche et tri dynamiques

La page catalogue est dynamique : recherche instantanée par nom et description,
tri par nom, prix croissant/décroissant ou stock, compteur de résultats mis à
jour en temps réel — le tout sans rechargement de page.

![Recherche et tri](docs/screenshots/03-recherche-tri.png)

### 4.4 Panier

Le panier permet d'ajuster les quantités et affiche le total en MAD.

![Panier](docs/screenshots/04-panier.png)

### 4.5 Confirmation de commande

Après validation, un **toast** confirme la création de la commande
(`Commande #N créée avec succès.`), le panier est vidé automatiquement et la
commande apparaît dans l'historique.

![Historique des commandes](docs/screenshots/07-historique-commandes.png)

---

## 6. Tests unitaires

Chaque service possède sa propre suite de tests Jest + Supertest, soit
**29 tests unitaires** au total :

| Service | Tests | Couverture |
|---|---|---|
| Catalogue | 9 | ≈ 95 % |
| Panier | 11 (inclut le vidage du panier) | ≈ 90 % |
| Commandes | 9 | ≈ 87 % |

![Tests Catalogue](docs/screenshots/09a-tests-catalogue.png)

![Tests Panier](docs/screenshots/09b-tests-panier.png)

![Tests Commandes](docs/screenshots/09c-tests-commandes.png)

![Test services catalogue](docs/screenshots/09d-test-services-catalogue.png)

Lancement :

```bash
cd services/catalogue && npm test
cd services/panier    && npm test
cd services/commandes && npm test
```

---

## 7. Docker Compose — environnement local

`docker-compose.yml` démarre les cinq conteneurs (PostgreSQL, catalogue,
panier, commandes, frontend) avec des *healthchecks* ; tous affichent l'état
`healthy`.

![Docker Compose ps](docs/screenshots/08-docker-compose.png)

Port frontend configurable via la variable `FRONTEND_PORT` (défaut : 8080).

---

## 8. CI/CD — Jenkins

Le pipeline Jenkins est défini dans un **Jenkinsfile monorepo**. Jenkins
tourne dans un conteneur personnalisé (`shopflow/jenkins:tools`) incluant
Node.js, le CLI Docker, Docker Compose et kubectl, avec accès au socket Docker
et au kubeconfig Minikube.

Étapes du pipeline :

1. checkout du dépôt ;
2. installation des dépendances + **tests unitaires des 3 services** ;
3. build des images Docker (services + frontend) ;
4. publication sur Docker Hub (`PUSH_IMAGES=true`) ;
5. déploiement Kubernetes avec rollouts (`DEPLOY_K8S=true`).

Le build **#8** s'est terminé en `SUCCESS` : tests verts, images publiées
(tag `v8`) et cinq Deployments mis à jour sur Minikube.

![Jenkins build SUCCESS](docs/screenshots/11-jenkins-success.png)

Le pipeline valide la variable `IMAGE_NAMESPACE` avant la publication afin
d'éviter les pushes vers un mauvais namespace Docker Hub.

### Pipelines indépendants par microservice

Conformément au défi technique du sujet, chaque microservice dispose de
**son propre pipeline Jenkins** et de **son propre cycle de versions** :

| Job Jenkins | Jenkinsfile | Portée |
|---|---|---|
| `shopflow-catalogue` | `ci/jenkins/pipelines/catalogue/Jenkinsfile` | Catalogue uniquement |
| `shopflow-panier` | `ci/jenkins/pipelines/panier/Jenkinsfile` | Panier uniquement |
| `shopflow-commandes` | `ci/jenkins/pipelines/commandes/Jenkinsfile` | Commandes uniquement |

Chaque pipeline indépendant teste, construit, publie et déploie **un seul
microservice** : le déploiement utilise `kubectl set image` sur le Deployment
concerné, si bien que les pods des autres services **ne sont jamais
recréés**. Un paramètre `SERVICE_VERSION` (ex : `v2`) permet de publier une
version explicite d'un microservice indépendamment des autres.

Création des trois jobs :

```bash
JENKINS_PASSWORD=xxxx ./scripts/create-jenkins-jobs.sh
```

Le pipeline monorepo reste disponible comme vue globale (services + frontend
en une seule exécution).

#### Résultats

Le build #5 du pipeline Catalogue s'est terminé en `SUCCESS` : tests verts
(9/9), image `ouzziki/catalogue:v2` construite, publiée sur Docker Hub et
déployée sur Kubernetes via son Deployment seul.

![Pipeline Catalogue v2 SUCCESS](docs/screenshots/20-jenkins-catalogue-v2.png)

Les trois jobs indépendants sont visibles à côté du pipeline monorepo :

![Jobs Jenkins indépendants](docs/screenshots/22-jenkins-jobs-independants.png)

Chaque pipeline a déployé **son** service uniquement : le Catalogue, le
Panier et les Commandes tournent chacun sur leur image `v2` produite par
leur propre pipeline, tandis que le frontend et PostgreSQL n'ont pas été
recréés.

![Pods déployés en v2 par pipelines indépendants](docs/screenshots/21-pods-v2-pipelines-independants.png)

---

## 9. Publication Docker Hub

Les images sont publiées sous le namespace `ouzziki` :

- `ouzziki/catalogue`
- `ouzziki/panier`
- `ouzziki/commandes`
- `ouzziki/frontend`

![Images Docker Hub](docs/screenshots/12-dockerhub-images.png)

---

## 10. Déploiement Kubernetes

Le cluster **Minikube** héberge le namespace `shopflow` : 4 Deployments
(catalogue, panier, commandes, frontend) + un StatefulSet PostgreSQL, exposés
par des Services et routés par un **Ingress nginx** :

- `/` → frontend ;
- `/api/catalogue/*` → service catalogue ;
- `/api/panier/*` → service panier ;
- `/api/commandes/*` → service commandes.

### 9.1 Pods

![Pods Kubernetes](docs/screenshots/13-kubernetes-pods.png)

### 9.2 Deployments

![Deployments Kubernetes](docs/screenshots/14-kubernetes-deployments.png)

### 9.3 Services et Ingress

![Services et Ingress](docs/screenshots/15-kubernetes-ingress.png)

### 9.4 Validation des routes Ingress

Les routes ont été testées via un port-forward du contrôleur Ingress
(`kubectl -n ingress-nginx port-forward service/ingress-nginx-controller
18080:80`) : catalogue, panier et commandes répondent correctement.

![Tests des routes Ingress](docs/screenshots/16-tests-ingress.png)

Déploiement et suppression :

```bash
./scripts/deploy-all.sh    # déploiement complet
./scripts/teardown-all.sh  # suppression propre
```

---

## 11. Supervision — Nagios

Nagios Core surveille la disponibilité HTTP des quatre composants :

| Hôte surveillé | Service | Contrôle |
|---|---|---|
| shopflow-frontend | Frontend HTTP health | `check_http` port 80 |
| shopflow-catalogue | Catalogue HTTP health | `check_http /health :3000` |
| shopflow-panier | Panier HTTP health | `check_http /health :3001` |
| shopflow-commandes | Commandes HTTP health | `check_http /health :3002` |

Les quatre services sont en état **OK** (HTTP 200), avec les temps de réponse
affichés par Nagios.

![Dashboard Nagios](docs/screenshots/17-nagios-dashboard.png)

### Déclenchement d'alertes en cas d'anomalie

Le scénario d'anomalie a été démontré en direct : à l'arrêt puis au gel du
conteneur Catalogue, Nagios détecte la perte du service et bascule en état
**CRITICAL** (socket timeout), puis notifie le contact configuré, avant un
retour automatique à **OK** une fois le service rétabli :

![Alerte Nagios CRITICAL](docs/screenshots/23-nagios-alerte-critical.png)

![Retour à l'état normal](docs/screenshots/24-nagios-retour-ok.png)

La configuration (hôtes, services, contacts, commandes de notification) vit
dans `monitoring/nagios/conf.d/` et est montée dans le conteneur Nagios,
relié au réseau Compose de la plateforme.

---

## 12. Gestion des versions

Le projet suit le **versioning sémantique**. Chaque version est taguée et
publiée comme GitHub Release avec ses notes :

| Version | Contenu principal |
|---|---|
| `v0.1.0` | MVP : 3 services, tests, Docker Compose, manifests K8s |
| `v0.2.0` | Contrat d'API documenté, seeds enrichis |
| `v0.2.1` | Correctifs pipeline (validation `IMAGE_NAMESPACE`) |
| `v0.2.2` | Intégration Nagios |
| `v0.2.3` | Vidage du panier après commande |
| `v0.2.4` | Identité visuelle ShopSmart, 6 produits, photos réalistes |
| `v1.0.0` | **Version finale** : rapport complet, diagrammes, CI/CD, K8s, Nagios validés |
| `v1.1.0` | Pipelines Jenkins indépendants par microservice + démo d'alertes Nagios |

![GitHub Releases](docs/screenshots/18-github-releases.png)

---

## 13. Gouvernance du dépôt

La branche `main` est protégée sur GitHub :

- **Pull Request obligatoire** avant fusion ;
- **1 approbation requise** ;
- approbations obsolètes invalidées à chaque nouveau push ;
- **historique linéaire exigé** ;
- **force-push interdit** ;
- **suppression de branche interdite**.

Le workflow appliqué : branches `feature/*` → `dev` → Pull Request → `main`.

![Protection de la branche main](docs/screenshots/19-branch-protection.png)

---

## 14. Sécurité

- **Identifiants** : aucune donnée sensible dans le dépôt ; mots de passe via
  variables d'environnement (`NAGIOSADMIN_PASSWORD`, secrets PostgreSQL).
- **Dépendances runtime** : `npm audit --omit=dev` sans vulnérabilité ; les
  3 alertes faibles restantes sont limitées aux outils de développement
  (Jest) et détaillées dans la section « Sécurité ».
- **Images Docker** : bases Alpine, pas de root inutile, images légères.
- **Branche protégée** : voir section 13.
- **Crédits images** : sources photographiques listées dans
  [`frontend/ATTRIBUTIONS.md`](frontend/ATTRIBUTIONS.md).

---

## 15. Conclusion et perspectives

Le projet atteint son objectif : une plateforme e-commerce microservices
**fonctionnelle de bout en bout**, équipée d'une chaîne DevOps complète —
tests automatisés, conteneurisation, orchestration Kubernetes, pipeline
CI/CD, supervision, versioning et gouvernance Git.

**Perspectives d'évolution :**

- authentification utilisateur (JWT) et persistance du panier par utilisateur ;
- Helm chart pour simplifier les déploiements Kubernetes ;
- exploration de Docker Swarm en alternative d'orchestration ;
- définition de `requests` / `limits` de ressources pour tous les pods ;
- scan de vulnérabilités des images (Trivy) dans le pipeline ;
- déploiement continu automatique (webhook Jenkins) ;
- monitoring applicatif (Prometheus + Grafana) en complément de Nagios ;

---

