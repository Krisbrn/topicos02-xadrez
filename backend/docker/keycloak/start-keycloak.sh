#!/usr/bin/env bash
set -euo pipefail

TEMPLATE="/opt/keycloak/templates/realm-export.json"
IMPORT_DIR="/opt/keycloak/data/import"
TARGET="$IMPORT_DIR/realm-export.json"

mkdir -p "$IMPORT_DIR"

json_escape() {
  local s="$1"
  s="${s//\\/\\\\}"
  s="${s//\"/\\\"}"
  printf '%s' "$s"
}

CONTENT="$(<"$TEMPLATE")"
CLIENT_ID_RAW="${GOOGLE_CLIENT_ID:-}"
CLIENT_SECRET_RAW="${GOOGLE_CLIENT_SECRET:-}"

CLIENT_ID_ESC="$(json_escape "$CLIENT_ID_RAW")"
CLIENT_SECRET_ESC="$(json_escape "$CLIENT_SECRET_RAW")"

CONTENT="${CONTENT//__GOOGLE_CLIENT_ID__/$CLIENT_ID_ESC}"
CONTENT="${CONTENT//__GOOGLE_CLIENT_SECRET__/$CLIENT_SECRET_ESC}"

if [ -z "$CLIENT_ID_RAW" ] || [ -z "$CLIENT_SECRET_RAW" ]; then
  # Desabilita o IdP Google apenas quando as variáveis não foram informadas,
  # mantendo o login tradicional com usuário/e-mail e senha 100% funcional.
  CONTENT="${CONTENT/\"providerId\": \"google\",
      \"enabled\": true,/\"providerId\": \"google\",
      \"enabled\": false,}"
  echo "[keycloak-init] GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET não informados — login tradicional ativo e IdP Google desabilitado até configuração."
else
  echo "[keycloak-init] Credenciais do Google IdP injetadas com sucesso a partir das variáveis de ambiente."
fi

FRONTEND_URL_RAW="${FRONTEND_URL:-}"
FRONTEND_URL_RAW="${FRONTEND_URL_RAW%/}"
if [ -n "$FRONTEND_URL_RAW" ]; then
  FRONTEND_URL_ESC="$(json_escape "$FRONTEND_URL_RAW")"
  OLD_REDIRECTS='"http://localhost:8080/*",
        "http://localhost:4200/*",
        "http://localhost:4200"'
  NEW_REDIRECTS="\"http://localhost:8080/*\",
        \"http://localhost:4200/*\",
        \"http://localhost:4200\",
        \"${FRONTEND_URL_ESC}/*\",
        \"${FRONTEND_URL_ESC}\""
  CONTENT="${CONTENT/"$OLD_REDIRECTS"/$NEW_REDIRECTS}"
  echo "[keycloak-init] FRONTEND_URL adicionada às redirectUris de backend-api: $FRONTEND_URL_RAW"
fi

KEYCLOAK_SSL_REQUIRED_RAW="${KEYCLOAK_SSL_REQUIRED:-}"
if [ -n "$KEYCLOAK_SSL_REQUIRED_RAW" ]; then
  KEYCLOAK_SSL_REQUIRED_ESC="$(json_escape "$KEYCLOAK_SSL_REQUIRED_RAW")"
  CONTENT="${CONTENT/\"sslRequired\": \"external\"/\"sslRequired\": \"${KEYCLOAK_SSL_REQUIRED_ESC}\"}"
  echo "[keycloak-init] sslRequired do realm ajustado para: $KEYCLOAK_SSL_REQUIRED_RAW"
fi

KEYCLOAK_CLIENT_SECRET_RAW="${KEYCLOAK_CLIENT_SECRET:-}"
if [ -n "$KEYCLOAK_CLIENT_SECRET_RAW" ]; then
  KEYCLOAK_CLIENT_SECRET_ESC="$(json_escape "$KEYCLOAK_CLIENT_SECRET_RAW")"
  CONTENT="${CONTENT/\"secret\": \"jOMaZxFV2yr83XoTNIwoFnObpn8cRxKf\"/\"secret\": \"${KEYCLOAK_CLIENT_SECRET_ESC}\"}"
  echo "[keycloak-init] Secret do client backend-api sobrescrito via variável de ambiente."
fi

printf '%s' "$CONTENT" > "$TARGET"

exec /opt/keycloak/bin/kc.sh start-dev --import-realm
