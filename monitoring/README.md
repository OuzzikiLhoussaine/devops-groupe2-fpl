# Supervision ShopFlow

ShopFlow utilise Nagios pour vérifier la disponibilité HTTP des quatre composants.

## Checks configurés

| Composant | Adresse Docker | Endpoint | Intervalle |
|---|---|---|---:|
| Frontend | `frontend:80` | `/` | 2 minutes |
| Catalogue | `catalogue:3000` | `/health` | 2 minutes |
| Panier | `panier:3001` | `/health` | 2 minutes |
| Commandes | `commandes:3002` | `/health` | 2 minutes |

Les configurations sont dans `monitoring/nagios/conf.d/` :

- `hosts.cfg` : hôtes surveillés ;
- `services.cfg` : vérifications HTTP ;
- `contacts.cfg` : contact et règles de notification ;
- `notification-commands.cfg` : commandes email.

## Démarrage avec Docker Compose

Lancer d’abord l’environnement ShopFlow :

```bash
docker compose up -d
```

Puis démarrer Nagios sur le même réseau Docker :

```bash
docker compose -f monitoring/nagios/docker-compose.yml up -d
```

L’interface est disponible sur :

```text
http://localhost:8082/nagios
```

Identifiants locaux par défaut de l’image :

```text
Utilisateur : nagiosadmin
Mot de passe : nagios
```

Changer le mot de passe avant toute utilisation réelle :

```bash
NAGIOSADMIN_PASSWORD='un-mot-de-passe-fort' \
  docker compose -f monitoring/nagios/docker-compose.yml up -d
```

Le port peut être modifié :

```bash
NAGIOS_PORT=8083 docker compose -f monitoring/nagios/docker-compose.yml up -d
```

Le chemin de montage est prévu pour l’image `jasonrivers/nagios`. Vérifier la configuration dans les logs après le premier démarrage.

## Procédure de test d’alerte

1. Vérifier que les quatre services sont `UP` dans Nagios ;
2. arrêter le conteneur Panier :

   ```bash
   docker compose stop panier
   ```

3. attendre les checks Nagios et vérifier l’état `CRITICAL` ;
4. vérifier la réception de la notification ;
5. redémarrer le service :

   ```bash
   docker compose start panier
   ```

6. attendre le retour à l’état `OK` et la notification de rétablissement.

L’adresse email `shopflow-alerts@example.com` doit être remplacée par une adresse réelle et un serveur SMTP doit être configuré avant d’utiliser les notifications.
