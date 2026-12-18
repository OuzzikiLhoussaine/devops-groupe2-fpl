#!/bin/bash
# scripts/teardown.sh
# Supprime l'application ShopFlow du cluster.
#
# Usage :
#   ./scripts/teardown.sh         supprime l'application, garde le namespace,
#                                 le volume PostgreSQL et la configuration
#   ./scripts/teardown.sh --all   supprime tout le namespace "shopflow"
#                                 (base de données comprise)

set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
K8S="$ROOT/infra/kubernetes"
NS=shopflow

if ! kubectl get namespace "$NS" >/dev/null 2>&1; then
  echo "Namespace $NS absent : rien à supprimer."
  exit 0
fi

if [ "${1:-}" = "--all" ]; then
  echo "==> Suppression du namespace $NS (tout, y compris les données)"
  kubectl delete namespace "$NS" --wait=true
  exit 0
fi

echo "==> Suppression de l'Ingress et des services"
for f in ingress frontend commandes panier catalogue; do
  kubectl delete -f "$K8S/$f.yaml" --ignore-not-found
done
echo "==> Suppression de PostgreSQL (volume conservé)"
kubectl -n "$NS" delete deployment/postgres service/postgres --ignore-not-found

echo
kubectl -n "$NS" get all,pvc
echo
echo "Conservés : namespace $NS, volume postgres-data, configuration."
echo "Tout supprimer : ./scripts/teardown.sh --all"
