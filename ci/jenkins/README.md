# Jenkins — ShopFlow

Un pipeline **indépendant par microservice**. Chacun ne se lance que si son
service change :

| Job | Jenkinsfile | Surveille | Image publiée |
|---|---|---|---|
| `shopflow-catalogue` | `pipelines/catalogue/Jenkinsfile` | `services/catalogue/**` | `ouzziki/catalogue` |
| `shopflow-panier` | `pipelines/panier/Jenkinsfile` | `services/panier/**` | `ouzziki/panier` |
| `shopflow-commandes` | `pipelines/commandes/Jenkinsfile` | `services/commandes/**` | `ouzziki/commandes` |

Étapes de chaque pipeline :

1. **Lint** : `npm ci`, puis `node --check` sur chaque fichier de `src/` (et ESLint si le service a une configuration ESLint)
2. **Tests** : `npm test -- --ci` (Jest, base de données simulée)
3. **Build image** : `docker build -t ouzziki/<service>:v<build> -t ouzziki/<service>:latest services/<service>`
4. **Push Docker Hub** : les deux tags
5. **Déploiement** : `kubectl -n shopflow set image deployment/<service> ...` puis `rollout status`

Le dépôt est interrogé toutes les 2 minutes (`pollSCM`). Un lancement manuel
(« Lancer un build ») exécute toujours toutes les étapes.

## 1. Construire et lancer Jenkins

Prérequis : Minikube démarré (driver docker), application déployée une
première fois avec `./scripts/deploy-all.sh`.

```bash
docker build -t shopflow-jenkins ci/jenkins

docker run -d --name jenkins \
  --network minikube \
  -p 8088:8080 -p 50000:50000 \
  -v jenkins_home:/var/jenkins_home \
  -v /var/run/docker.sock:/var/run/docker.sock \
  --group-add "$(stat -c %g /var/run/docker.sock)" \
  --restart unless-stopped \
  shopflow-jenkins
```

- `--network minikube` : Jenkins joint directement l'API de Minikube (`https://192.168.49.2:8443`).
- Le socket Docker de l'hôte permet à Jenkins de construire les images.
- Port **8088**, comme le Jenkins déjà utilisé par le groupe (8080 est pris par Nagios).

Interface : http://localhost:8088

Mot de passe initial :

```bash
docker exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword
```

Choisir « Installer les plugins suggérés », créer le compte admin.

## 2. Credentials (Administrer Jenkins → Credentials → System → Global)

| ID | Type | Contenu |
|---|---|---|
| `dockerhub-credentials` | Username with password | compte Docker Hub `ouzziki` + **Access Token** Docker Hub (pas le mot de passe) |
| `kubeconfig-minikube` | Secret file | fichier `~/kubeconfig-jenkins` généré par `./scripts/create-jenkins-jobs.sh` |

## 3. Créer les 3 jobs

Dans Jenkins : clic sur votre nom → **Security** → **API Token** → *Add new token*.

```bash
JENKINS_USER=admin JENKINS_TOKEN=<token> ./scripts/create-jenkins-jobs.sh
```

Le script :

1. génère `~/kubeconfig-jenkins` (hors du dépôt ; kubeconfig Minikube avec l'adresse vue depuis le conteneur Jenkins) ;
2. crée ou met à jour les jobs `shopflow-catalogue`, `shopflow-panier`, `shopflow-commandes`, de type *Pipeline from SCM* sur ce dépôt, chacun avec son `Jenkinsfile`.

Variables optionnelles : `JENKINS_URL` (défaut `http://localhost:8088`),
`REPO_URL` (défaut `https://github.com/OuzzikiLhoussaine/devops-groupe2-fpl.git`),
`BRANCH` (défaut `main`).

## 4. Tester

Lancer `shopflow-catalogue` à la main → les 5 étapes passent au vert, puis :

```bash
kubectl -n shopflow get deploy catalogue -o jsonpath='{.spec.template.spec.containers[0].image}'
# ouzziki/catalogue:v1
```

## Dépannage

| Symptôme | Cause / solution |
|---|---|
| `permission denied ... docker.sock` | relancer le conteneur avec `--group-add "$(stat -c %g /var/run/docker.sock)"` |
| `Unable to connect to the server` au déploiement | le conteneur n'est pas sur le réseau `minikube`, ou le credential `kubeconfig-minikube` est absent/ancien : régénérer avec le script |
| `package.json introuvable` (Panier) | `services/panier/` n'est pas encore dans le dépôt |
| `denied: requested access to the resource is denied` | mauvais token Docker Hub dans `dockerhub-credentials` |
| Toutes les étapes « skipped » | aucun changement dans `services/<service>/` : lancer le build à la main |
