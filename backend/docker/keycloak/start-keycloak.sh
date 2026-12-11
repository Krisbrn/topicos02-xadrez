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

KEYCLOAK_VERIFY_EMAIL_RAW="${KEYCLOAK_VERIFY_EMAIL:-}"
if [ "$KEYCLOAK_VERIFY_EMAIL_RAW" = "true" ] || [ "$KEYCLOAK_VERIFY_EMAIL_RAW" = "false" ]; then
  CONTENT="${CONTENT/\"verifyEmail\": false/\"verifyEmail\": ${KEYCLOAK_VERIFY_EMAIL_RAW}}"
  echo "[keycloak-init] verifyEmail do realm ajustado para: $KEYCLOAK_VERIFY_EMAIL_RAW"
fi

KEYCLOAK_SMTP_HOST_RAW="${KEYCLOAK_SMTP_HOST:-}"
if [ -n "$KEYCLOAK_SMTP_HOST_RAW" ]; then
  SMTP_HOST_ESC="$(json_escape "$KEYCLOAK_SMTP_HOST_RAW")"
  SMTP_PORT_ESC="$(json_escape "${KEYCLOAK_SMTP_PORT:-587}")"
  SMTP_FROM_ESC="$(json_escape "${KEYCLOAK_SMTP_FROM:-${KEYCLOAK_SMTP_USER:-nao-responder@gambitostore.local}}")"
  SMTP_FROM_NAME_ESC="$(json_escape "${KEYCLOAK_SMTP_FROM_NAME:-Gambito Store}")"
  SMTP_STARTTLS_ESC="$(json_escape "${KEYCLOAK_SMTP_STARTTLS:-true}")"
  SMTP_SSL_ESC="$(json_escape "${KEYCLOAK_SMTP_SSL:-false}")"
  SMTP_USER_RAW="${KEYCLOAK_SMTP_USER:-}"
  SMTP_PASS_RAW="${KEYCLOAK_SMTP_PASSWORD:-}"

  OLD_SMTP='"smtpServer": {
    "replyToDisplayName": "",
    "starttls": "false",
    "auth": "",
    "port": "1025",
    "host": "mailhog",
    "replyTo": "",
    "from": "Xadrez@comercio.com",
    "fromDisplayName": "ADM",
    "envelopeFrom": "",
    "ssl": "false"
  }'

  if [ -n "$SMTP_USER_RAW" ]; then
    SMTP_USER_ESC="$(json_escape "$SMTP_USER_RAW")"
    SMTP_PASS_ESC="$(json_escape "$SMTP_PASS_RAW")"
    NEW_SMTP="\"smtpServer\": {
    \"replyToDisplayName\": \"\",
    \"starttls\": \"${SMTP_STARTTLS_ESC}\",
    \"auth\": \"true\",
    \"port\": \"${SMTP_PORT_ESC}\",
    \"host\": \"${SMTP_HOST_ESC}\",
    \"replyTo\": \"\",
    \"from\": \"${SMTP_FROM_ESC}\",
    \"fromDisplayName\": \"${SMTP_FROM_NAME_ESC}\",
    \"envelopeFrom\": \"\",
    \"ssl\": \"${SMTP_SSL_ESC}\",
    \"user\": \"${SMTP_USER_ESC}\",
    \"password\": \"${SMTP_PASS_ESC}\"
  }"
  else
    NEW_SMTP="\"smtpServer\": {
    \"replyToDisplayName\": \"\",
    \"starttls\": \"${SMTP_STARTTLS_ESC}\",
    \"auth\": \"\",
    \"port\": \"${SMTP_PORT_ESC}\",
    \"host\": \"${SMTP_HOST_ESC}\",
    \"replyTo\": \"\",
    \"from\": \"${SMTP_FROM_ESC}\",
    \"fromDisplayName\": \"${SMTP_FROM_NAME_ESC}\",
    \"envelopeFrom\": \"\",
    \"ssl\": \"${SMTP_SSL_ESC}\"
  }"
  fi

  CONTENT="${CONTENT/"$OLD_SMTP"/$NEW_SMTP}"
  echo "[keycloak-init] SMTP do realm configurado via variáveis de ambiente (host: $KEYCLOAK_SMTP_HOST_RAW:${KEYCLOAK_SMTP_PORT:-587})."
fi

printf '%s' "$CONTENT" > "$TARGET"

exec /opt/keycloak/bin/kc.sh start-dev --import-realm
