#!/bin/bash
# scripts/deploy-all.sh
# Déploie toute l'application ShopFlow sur Minikube, namespace "shopflow" :
#   namespace -> config -> postgres -> catalogue -> panier -> commandes -> frontend -> ingress
# puis vérifie que chaque Deployment est prêt.
#
# Usage : ./scripts/deploy-all.sh            (depuis n'importe quel dossier)
#         ./scripts/deploy-all.sh --no-test  (sans le test des routes à la fin)
#
# À la fin, chaque route de l'Ingress est testée avec curl. Sous WSL, l'IP de
# Minikube n'est pas joignable : le script ouvre lui-même un port-forward
# temporaire vers le contrôleur Ingress (port 8081).
#
# Variables optionnelles :
#   POSTGRES_PASSWORD  autre mot de passe que celui de config.yaml ("shopflow")
#   TIMEOUT            attente max par Deployment en secondes (défaut 180)
#   BASE_URL           URL à tester (ex. http://$(minikube ip)) au lieu du port-forward

set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
K8S="$ROOT/infra/kubernetes"
NS=shopflow
TIMEOUT="${TIMEOUT:-180}"
RUN_TESTS=true
[ "${1:-}" = "--no-test" ] && RUN_TESTS=false
FAILED=()

step() { echo; echo "==> $*"; }
die()  { echo "ERREUR : $*" >&2; exit 1; }

command -v kubectl >/dev/null || die "kubectl n'est pas installé."
kubectl cluster-info >/dev/null 2>&1 || die "cluster injoignable. Démarrer Minikube : minikube start"
echo "Contexte kubectl : $(kubectl config current-context)"

if command -v minikube >/dev/null \
   && ! grep -Eq '^\| ingress +\|.*enabled' <<< "$(minikube addons list 2>/dev/null)"; then
  step "Activation de l'addon ingress de Minikube"
  minikube addons enable ingress || die "impossible d'activer l'addon ingress"
fi

step "1/8 Namespace $NS"
kubectl apply -f "$K8S/namespace.yaml" || die "namespace"

step "2/8 Configuration (ConfigMap, Secret, scripts SQL)"
kubectl apply -f "$K8S/config.yaml" || die "config.yaml"
# Scripts SQL toujours synchronisés avec services/*/db/*.sql
SQL_ARGS=()
n=1
for f in catalogue/db/schema.sql catalogue/db/seed.sql commandes/db/schema.sql commandes/db/seed.sql; do
  if [ -f "$ROOT/services/$f" ]; then
    svc="${f%%/*}"
    SQL_ARGS+=("--from-file=0${n}-${svc}-$(basename "$f")=$ROOT/services/$f")
  fi
  n=$((n + 1))
done
if [ "${#SQL_ARGS[@]}" -gt 0 ]; then
  kubectl -n "$NS" create configmap postgres-init "${SQL_ARGS[@]}" \
    --dry-run=client -o yaml | kubectl apply -f - || die "ConfigMap postgres-init"
fi
if [ -n "${POSTGRES_PASSWORD:-}" ]; then
  echo "Mot de passe PostgreSQL personnalisé"
  kubectl -n "$NS" create secret generic shopflow-db \
    --from-literal=POSTGRES_PASSWORD="$POSTGRES_PASSWORD" \
    --from-literal=DATABASE_URL="postgresql://shopflow:${POSTGRES_PASSWORD}@postgres:5432/shopflow" \
    --dry-run=client -o yaml | kubectl apply -f - || die "Secret shopflow-db"
fi

step "3/8 PostgreSQL"
kubectl apply -f "$K8S/postgres.yaml" || die "postgres.yaml"
kubectl -n "$NS" rollout status deploy/postgres --timeout="${TIMEOUT}s" \
  || { echo "ATTENTION : PostgreSQL pas prêt"; FAILED+=("postgres"); }

i=4
for svc in catalogue panier commandes frontend; do
  step "$i/8 ${svc^}"
  kubectl apply -f "$K8S/$svc.yaml" || FAILED+=("$svc (apply)")
  i=$((i + 1))
done

step "8/8 Ingress"
# Juste après l'activation de l'addon, le webhook peut refuser l'Ingress quelques secondes.
for try in 1 2 3 4 5 6; do
  kubectl apply -f "$K8S/ingress.yaml" && break
  [ "$try" = 6 ] && { FAILED+=("ingress"); break; }
  echo "Contrôleur Ingress pas encore prêt, nouvel essai dans 10 s..."
  sleep 10
done

step "Vérification (attente max ${TIMEOUT}s par service)"
for svc in catalogue panier commandes frontend; do
  if kubectl -n "$NS" rollout status "deploy/$svc" --timeout="${TIMEOUT}s"; then
    echo "    OK : $svc"
  else
    echo "    ÉCHEC : $svc" >&2
    kubectl -n "$NS" get pods -l "app=$svc" --no-headers 2>/dev/null | sed 's/^/      /'
    FAILED+=("$svc (rollout)")
  fi
done

echo
echo "================ Résumé ================"
kubectl -n "$NS" get pods,svc,ingress

# ------------------------------------------------------------ test des routes
ROUTES_OK=true
if $RUN_TESTS; then
  echo
  echo "================ Test des routes ================"
  PF_PID=""
  URL="${BASE_URL:-}"
  if [ -z "$URL" ]; then
    kubectl -n ingress-nginx port-forward svc/ingress-nginx-controller 8081:80 >/dev/null 2>&1 &
    PF_PID=$!
    URL="http://127.0.0.1:8081"
    sleep 3
  fi
  check() {
    local label="$1" path="$2" code
    code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 "${URL}${path}" || true)
    if [ "$code" = "200" ]; then
      printf "OK      %-12s %-30s HTTP %s\n" "$label" "$path" "$code"
    else
      printf "ÉCHEC   %-12s %-30s HTTP %s\n" "$label" "$path" "${code:-000}"
      ROUTES_OK=false
    fi
  }
  echo "Sur $URL"
  check "catalogue" "/api/catalogue/health"
  check "catalogue" "/api/catalogue/products"
  check "panier"    "/api/panier/health"
  check "panier"    "/api/panier/cart/user1"
  check "commandes" "/api/commandes/health"
  check "commandes" "/api/commandes/orders/user1"
  check "frontend"  "/"
  [ -n "$PF_PID" ] && kill "$PF_PID" 2>/dev/null
  $ROUTES_OK || FAILED+=("routes")
fi

echo
if [ "${#FAILED[@]}" -gt 0 ]; then
  echo "ÉCHECS : ${FAILED[*]}" >&2
  echo "Diagnostic : kubectl -n $NS describe pod -l app=<service>  |  kubectl -n $NS logs deploy/<service>" >&2
  echo "(ImagePullBackOff = image absente de Docker Hub : lancer le pipeline Jenkins du service)" >&2
  exit 1
fi
IP="$(minikube ip 2>/dev/null || echo '<minikube ip>')"
echo "Déploiement terminé : http://$IP/"
echo "Sous WSL / Docker Desktop : kubectl -n ingress-nginx port-forward svc/ingress-nginx-controller 8081:80"
echo "                            puis http://localhost:8081/"
