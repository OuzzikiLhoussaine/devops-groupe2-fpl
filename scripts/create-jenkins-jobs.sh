#!/bin/bash
# scripts/create-jenkins-jobs.sh
# Crée (ou met à jour) les 3 jobs Jenkins de ShopFlow :
#   shopflow-catalogue, shopflow-panier, shopflow-commandes
# Chaque job est un "Pipeline from SCM" sur le dépôt, avec son Jenkinsfile
# ci/jenkins/pipelines/<service>/Jenkinsfile.
#
# Génère aussi ~/kubeconfig-jenkins, à ajouter dans Jenkins comme credential
# "Secret file" avec l'ID kubeconfig-minikube.
#
# Usage :
#   JENKINS_USER=admin JENKINS_TOKEN=<api-token> ./scripts/create-jenkins-jobs.sh
# Variables optionnelles :
#   JENKINS_URL  (défaut http://localhost:8088)
#   REPO_URL     (défaut https://github.com/OuzzikiLhoussaine/devops-groupe2-fpl.git)
#   BRANCH       (défaut main)
#   KUBECONFIG_OUT  chemin du kubeconfig généré (défaut ~/kubeconfig-jenkins)

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
JENKINS_URL="${JENKINS_URL:-http://localhost:8088}"
REPO_URL="${REPO_URL:-https://github.com/OuzzikiLhoussaine/devops-groupe2-fpl.git}"
BRANCH="${BRANCH:-main}"
SERVICES=(catalogue panier commandes)

: "${JENKINS_USER:?Définir JENKINS_USER (utilisateur Jenkins)}"
: "${JENKINS_TOKEN:?Définir JENKINS_TOKEN (Jenkins > votre nom > Security > API Token)}"
command -v curl >/dev/null || { echo "ERREUR : curl manquant" >&2; exit 1; }

# ------------------------------------------------------------------ 1. kubeconfig
echo "==> 1/2 kubeconfig pour Jenkins"
if command -v kubectl >/dev/null && kubectl config current-context >/dev/null 2>&1; then
  KCFG="${KUBECONFIG_OUT:-$HOME/kubeconfig-jenkins}"   # hors du dépôt : jamais commité
  # Jenkins tourne sur le réseau Docker "minikube" : il joint l'API par l'IP
  # de Minikube, pas par le port 127.0.0.1 publié sur l'hôte.
  IP="$(minikube ip 2>/dev/null || true)"
  kubectl config view --flatten --minify > "$KCFG"
  if [ -n "$IP" ]; then
    sed -i.bak -E "s#server: https://[^ ]+#server: https://${IP}:8443#" "$KCFG" && rm -f "$KCFG.bak"
  fi
  chmod 600 "$KCFG"
  echo "    $KCFG créé (serveur : $(grep -m1 'server:' "$KCFG" | awk '{print $2}'))"
  echo "    -> à ajouter dans Jenkins : Credentials > Secret file > ID kubeconfig-minikube"
  echo "    (contient les clés du cluster : ne pas le mettre dans le dépôt)"
else
  echo "    kubectl non configuré : étape ignorée"
fi

# ------------------------------------------------------------------ 2. jobs
echo "==> 2/2 Jobs Jenkins sur $JENKINS_URL"
auth=(-u "${JENKINS_USER}:${JENKINS_TOKEN}")
code="$(curl -s -o /dev/null -w '%{http_code}' "${auth[@]}" "$JENKINS_URL/api/json")"
if [ "$code" != "200" ]; then
  echo "ERREUR : Jenkins injoignable ou identifiants refusés (HTTP $code) sur $JENKINS_URL" >&2
  exit 1
fi

job_xml() { # service
  cat <<XML
<?xml version='1.1' encoding='UTF-8'?>
<flow-definition plugin="workflow-job">
  <description>ShopFlow - pipeline $1 : lint, tests, build, push Docker Hub, deploiement Minikube (namespace shopflow).</description>
  <keepDependencies>false</keepDependencies>
  <properties/>
  <definition class="org.jenkinsci.plugins.workflow.cps.CpsScmFlowDefinition" plugin="workflow-cps">
    <scm class="hudson.plugins.git.GitSCM" plugin="git">
      <configVersion>2</configVersion>
      <userRemoteConfigs>
        <hudson.plugins.git.UserRemoteConfig>
          <url>${REPO_URL}</url>
        </hudson.plugins.git.UserRemoteConfig>
      </userRemoteConfigs>
      <branches>
        <hudson.plugins.git.BranchSpec>
          <name>*/${BRANCH}</name>
        </hudson.plugins.git.BranchSpec>
      </branches>
      <doGenerateSubmoduleConfigurations>false</doGenerateSubmoduleConfigurations>
      <submoduleCfg class="empty-list"/>
      <extensions/>
    </scm>
    <scriptPath>ci/jenkins/pipelines/$1/Jenkinsfile</scriptPath>
    <lightweight>true</lightweight>
  </definition>
  <triggers/>
  <disabled>false</disabled>
</flow-definition>
XML
}

for svc in "${SERVICES[@]}"; do
  job="shopflow-$svc"
  if [ ! -f "$ROOT/ci/jenkins/pipelines/$svc/Jenkinsfile" ]; then
    echo "    ATTENTION : ci/jenkins/pipelines/$svc/Jenkinsfile absent"
  fi
  exists="$(curl -s -o /dev/null -w '%{http_code}' "${auth[@]}" "$JENKINS_URL/job/$job/api/json")"
  if [ "$exists" = "200" ]; then
    url="$JENKINS_URL/job/$job/config.xml"; action="mis à jour"
  else
    url="$JENKINS_URL/createItem?name=$job"; action="créé"
  fi
  code="$(job_xml "$svc" | curl -s -o "/tmp/jenkins-$job.out" -w '%{http_code}' "${auth[@]}" \
          -X POST -H 'Content-Type: application/xml' --data-binary @- "$url")"
  if [ "$code" = "200" ]; then
    echo "    OK : $job $action"
  else
    echo "    ÉCHEC : $job (HTTP $code)" >&2
    head -c 300 "/tmp/jenkins-$job.out" >&2; echo >&2
    exit 1
  fi
done

echo
echo "Jobs prêts : $JENKINS_URL"
echo "Lancer un 1er build de chaque job à la main (le 1er build active la surveillance du dépôt)."
