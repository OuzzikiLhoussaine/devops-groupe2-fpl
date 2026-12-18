# Politique de sécurité

## État actuel

Les dépendances utilisées en production ont été vérifiées le 15 novembre 2026 :

```bash
npm audit --omit=dev
```

Résultat : aucune vulnérabilité de production pour les services Catalogue, Panier et Commandes.

Les images Docker de production installent uniquement les dépendances runtime avec `npm ci --omit=dev`.

## Vulnérabilités des outils de test

`npm audit` complet signale actuellement des vulnérabilités faibles dans la chaîne de dépendances Jest, via `deepmerge`.

La correction automatique proposée par npm impose un downgrade majeur vers Jest 25. Cette solution n’est pas appliquée car elle dégraderait l’environnement de test et risquerait de casser la configuration actuelle.

Les alertes sont limitées aux dépendances de développement et ne sont pas incluses dans les images Docker de production.

## Règles de mise à jour

Avant toute mise à jour de dépendances :

1. exécuter `npm audit --omit=dev` ;
2. vérifier l’impact de la version proposée ;
3. lancer les tests des services concernés ;
4. reconstruire les images Docker ;
5. ne jamais utiliser `npm audit fix --force` sans revue manuelle.

## Signalement

Pour signaler une vulnérabilité dans ce projet, créer une issue privée ou contacter le responsable du dépôt avant toute publication publique du détail technique.
