# infra/docker

Les Dockerfiles de l'application restent à côté de leur code :

| Image | Dockerfile | Construite par |
|---|---|---|
| `ouzziki/catalogue` | `services/catalogue/Dockerfile` | pipeline Jenkins `shopflow-catalogue` |
| `ouzziki/panier` | `services/panier/Dockerfile` | pipeline Jenkins `shopflow-panier` |
| `ouzziki/commandes` | `services/commandes/Dockerfile` | pipeline Jenkins `shopflow-commandes` |
| `ouzziki/frontend` | `frontend/Dockerfile` | à la main |
| `shopflow-jenkins` | `ci/jenkins/Dockerfile` | à la main (voir `ci/jenkins/README.md`) |

Construction manuelle d'une image, depuis la racine du dépôt :

```bash
docker build -t ouzziki/catalogue:dev services/catalogue
```
