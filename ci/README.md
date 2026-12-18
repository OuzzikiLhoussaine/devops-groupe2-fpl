# CI/CD — ShopFlow

| Dossier | Contenu |
|---|---|
| `jenkins/Dockerfile` | Image Jenkins avec Docker CLI, Node.js 20 et kubectl |
| `jenkins/pipelines/catalogue/Jenkinsfile` | Pipeline du service Catalogue |
| `jenkins/pipelines/panier/Jenkinsfile` | Pipeline du service Panier |
| `jenkins/pipelines/commandes/Jenkinsfile` | Pipeline du service Commandes |
| `jenkins/README.md` | Installation, credentials, création des jobs |

Chaque pipeline : **lint → tests → build image → push Docker Hub → déploiement** dans le namespace `shopflow` de Minikube.

```
git push (services/catalogue/...)
      │
      ▼
Jenkins shopflow-catalogue ── lint ── tests ── docker build ── docker push ouzziki/catalogue:vN
                                                                     │
                                                                     ▼
                                          kubectl -n shopflow set image deployment/catalogue
```

Démarrage rapide : voir [`jenkins/README.md`](jenkins/README.md).
