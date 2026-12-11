#!/bin/bash
# Configura o Workload Identity Federation para o GitHub Actions publicar sem chave guardada.
# Corre uma vez no Cloud Shell do projeto. Pode ser repetido sem estragar nada.
set -u
P=familia-garcia-9fc6a
REPO=garcialabss/familia-garcia
gcloud config set project "$P" -q >/dev/null 2>&1
PN=$(gcloud projects describe "$P" --format='value(projectNumber)')
SA=$(gcloud iam service-accounts list --filter='email~firebase-adminsdk' --format='value(email)' | head -1)
echo "1/4 APIs"; gcloud services enable iamcredentials.googleapis.com sts.googleapis.com -q
echo "2/4 pool"
gcloud iam workload-identity-pools describe github --location=global >/dev/null 2>&1 || \
  gcloud iam workload-identity-pools create github --location=global --display-name=GitHub -q
echo "3/4 provider (só este repositório, só o ramo main)"
gcloud iam workload-identity-pools providers describe repo --location=global --workload-identity-pool=github >/dev/null 2>&1 || \
  gcloud iam workload-identity-pools providers create-oidc repo --location=global --workload-identity-pool=github \
    --display-name="GitHub familia-garcia" --issuer-uri=https://token.actions.githubusercontent.com \
    --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.ref=assertion.ref" \
    --attribute-condition="assertion.repository=='$REPO' && assertion.ref=='refs/heads/main'" -q
echo "4/4 permissão para o repositório usar a conta de serviço"
gcloud iam service-accounts add-iam-policy-binding "$SA" --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/$PN/locations/global/workloadIdentityPools/github/attribute.repository/$REPO" -q >/dev/null && echo ok
echo
echo "PROVIDER=projects/$PN/locations/global/workloadIdentityPools/github/providers/repo"
echo "SA=$SA"
echo "Chaves criadas à mão nesta conta:"; gcloud iam service-accounts keys list --iam-account="$SA" --managed-by=user
echo FIM
