# Guide de contribution ShopFlow

## Branches

Le workflow recommandé est :

```text
feature/* → dev → main
```

- `main` : versions publiées et stables ;
- `dev` : intégration des fonctionnalités validées ;
- `feature/*` : développement d’une fonctionnalité isolée.

Exemples :

```bash
git switch dev
git pull origin dev
git switch -c feature/add-payment-service
```

## Avant un commit

Exécuter les tests des services modifiés :

```bash
cd services/catalogue && npm test
cd services/panier && npm test
cd services/commandes && npm test
```

Pour une validation complète :

```bash
docker compose config -q
git diff --check
```

## Messages de commit

Utiliser des messages courts et explicites :

```text
feat: add product search
fix: handle unavailable database
test: cover order history
docs: update deployment guide
build: update service image
ci: validate Jenkins pipeline
```

## Pull Requests

Chaque Pull Request doit expliquer :

- le problème traité ;
- la solution choisie ;
- les tests exécutés ;
- les éventuelles variables ou migrations nécessaires.

La checklist est disponible dans `.github/pull_request_template.md`.

La branche `main` est protégée sur GitHub. Les changements doivent passer par une Pull Request avec au moins une approbation. Le propriétaire du dépôt conserve le bypass administrateur nécessaire pour un projet individuel.

## Publication

Les releases sont créées depuis `main` avec un tag sémantique :

```bash
git tag -a v0.3.0 -m "Release v0.3.0"
git push origin v0.3.0
```
