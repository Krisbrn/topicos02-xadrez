#!/usr/bin/env bash
set -e

KEYCLOAK_URL="http://localhost:8180"
REALM="xadrez-e-comerce"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [ -f "$SCRIPT_DIR/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  source "$SCRIPT_DIR/.env"
  set +a
fi

echo "=========================================================="
echo "♟️ Configurando Usuários no Keycloak (Realm: $REALM)"
echo "=========================================================="

# 1. Obter Token de Administrador do Master Realm
echo "1. Obtendo token de administrador do Keycloak..."
AUTH_RESPONSE=$(curl -s -X POST "$KEYCLOAK_URL/realms/master/protocol/openid-connect/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "client_id=admin-cli" \
  -d "username=admin" \
  -d "password=admin" \
  -d "grant_type=password")

ADMIN_TOKEN=$(echo "$AUTH_RESPONSE" | grep -o '"access_token":"[^"]*' | cut -d'"' -f4)

if [ -z "$ADMIN_TOKEN" ]; then
  echo "❌ Erro: Não foi possível obter o token de admin do Keycloak."
  echo "Certifique-se de que o container do Keycloak está rodando em $KEYCLOAK_URL."
  echo "Resposta: $AUTH_RESPONSE"
  exit 1
fi

echo "✅ Token de admin obtido com sucesso!"

# Função para garantir role no usuário
assign_realm_role() {
  local USER_ID=$1
  local ROLE_NAME=$2

  local ROLE_JSON=$(curl -s -X GET "$KEYCLOAK_URL/admin/realms/$REALM/roles/$ROLE_NAME" \
    -H "Authorization: Bearer $ADMIN_TOKEN")

  if echo "$ROLE_JSON" | grep -q '"id"'; then
    curl -s -X POST "$KEYCLOAK_URL/admin/realms/$REALM/users/$USER_ID/role-mappings/realm" \
      -H "Authorization: Bearer $ADMIN_TOKEN" \
      -H "Content-Type: application/json" \
      -d "[$ROLE_JSON]" > /dev/null
    echo "  ↳ Role '$ROLE_NAME' atribuída com sucesso."
  else
    echo "  ⚠️ Role '$ROLE_NAME' não encontrada no realm."
  fi
}

# 2. Configurar Usuário ADMIN
echo "2. Configurando usuário 'admin' (Senha: admin123)..."
EXISTING_ADMIN=$(curl -s -X GET "$KEYCLOAK_URL/admin/realms/$REALM/users?username=admin" \
  -H "Authorization: Bearer $ADMIN_TOKEN")

ADMIN_ID=$(echo "$EXISTING_ADMIN" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4 || true)

if [ -z "$ADMIN_ID" ]; then
  curl -s -X POST "$KEYCLOAK_URL/admin/realms/$REALM/users" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
      "username": "admin",
      "email": "admin@xadrez.com",
      "firstName": "Administrador",
      "lastName": "Xeque-Mate",
      "enabled": true,
      "emailVerified": true,
      "credentials": [{"type": "password", "value": "admin123", "temporary": false}]
    }' > /dev/null

  ADMIN_ID=$(curl -s -X GET "$KEYCLOAK_URL/admin/realms/$REALM/users?username=admin" \
    -H "Authorization: Bearer $ADMIN_TOKEN" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)
  echo "  ↳ Usuário 'admin' criado (ID: $ADMIN_ID)."
else
  # Redefinir senha para admin123
  curl -s -X PUT "$KEYCLOAK_URL/admin/realms/$REALM/users/$ADMIN_ID/reset-password" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"type": "password", "value": "admin123", "temporary": false}' > /dev/null
  echo "  ↳ Usuário 'admin' já existia. Senha redefinida para 'admin123'."
fi

assign_realm_role "$ADMIN_ID" "ADMIN"

# 3. Configurar Usuário CLIENTE
echo "3. Configurando usuário 'cliente' (Senha: cliente123)..."
EXISTING_CLIENTE=$(curl -s -X GET "$KEYCLOAK_URL/admin/realms/$REALM/users?username=cliente" \
  -H "Authorization: Bearer $ADMIN_TOKEN")

CLIENTE_ID=$(echo "$EXISTING_CLIENTE" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4 || true)

if [ -z "$CLIENTE_ID" ]; then
  curl -s -X POST "$KEYCLOAK_URL/admin/realms/$REALM/users" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
      "username": "cliente",
      "email": "cliente@xadrez.com",
      "firstName": "Cliente",
      "lastName": "Xeque-Mate",
      "enabled": true,
      "emailVerified": true,
      "credentials": [{"type": "password", "value": "cliente123", "temporary": false}]
    }' > /dev/null

  CLIENTE_ID=$(curl -s -X GET "$KEYCLOAK_URL/admin/realms/$REALM/users?username=cliente" \
    -H "Authorization: Bearer $ADMIN_TOKEN" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)
  echo "  ↳ Usuário 'cliente' criado (ID: $CLIENTE_ID)."
else
  # Redefinir senha para cliente123
  curl -s -X PUT "$KEYCLOAK_URL/admin/realms/$REALM/users/$CLIENTE_ID/reset-password" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"type": "password", "value": "cliente123", "temporary": false}' > /dev/null
  echo "  ↳ Usuário 'cliente' já existia. Senha redefinida para 'cliente123'."
fi

assign_realm_role "$CLIENTE_ID" "CLIENTE"

# 4. Garantir configuração BFF (Authorization Code + Logout Redirect) no client confidencial 'backend-api'
echo "4. Atualizando client confidencial 'backend-api' para BFF OIDC (post.logout.redirect.uris)..."
BACKEND_CLIENT_JSON=$(curl -s -X GET "$KEYCLOAK_URL/admin/realms/$REALM/clients?clientId=backend-api" \
  -H "Authorization: Bearer $ADMIN_TOKEN")

BACKEND_CLIENT_UUID=$(echo "$BACKEND_CLIENT_JSON" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4 || true)

if [ -n "$BACKEND_CLIENT_UUID" ]; then
  FULL_BACKEND_CLIENT=$(curl -s -X GET "$KEYCLOAK_URL/admin/realms/$REALM/clients/$BACKEND_CLIENT_UUID" \
    -H "Authorization: Bearer $ADMIN_TOKEN")

  UPDATED_BACKEND_CLIENT=$(python3 -c '
import json, sys
client = json.loads(sys.stdin.read())
attrs = client.get("attributes") or {}
attrs["post.logout.redirect.uris"] = "+"
client["attributes"] = attrs
redirects = list(dict.fromkeys((client.get("redirectUris") or []) + [
    "http://localhost:8080/*",
    "http://localhost:4200/*",
    "http://localhost:4200"
]))
client["redirectUris"] = redirects
print(json.dumps(client))
' <<< "$FULL_BACKEND_CLIENT")

  curl -s -X PUT "$KEYCLOAK_URL/admin/realms/$REALM/clients/$BACKEND_CLIENT_UUID" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d "$UPDATED_BACKEND_CLIENT" > /dev/null
  echo "  ↳ Client 'backend-api' atualizado com post.logout.redirect.uris='+' e redirectUris do BFF!"
else
  echo "  ⚠️ Client 'backend-api' não encontrado no realm '$REALM'."
fi

# 5. Configurar/Atualizar Identity Provider Google via variáveis de ambiente (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET)
echo "5. Configurando Identity Provider Google no realm '$REALM'..."
if [ -n "${GOOGLE_CLIENT_ID:-}" ] && [ -n "${GOOGLE_CLIENT_SECRET:-}" ]; then
  GOOGLE_IDP_PAYLOAD=$(GOOGLE_CLIENT_ID="$GOOGLE_CLIENT_ID" GOOGLE_CLIENT_SECRET="$GOOGLE_CLIENT_SECRET" python3 -c '
import json, os
payload = {
    "alias": "google",
    "providerId": "google",
    "enabled": True,
    "updateProfileFirstLoginMode": "off",
    "trustEmail": True,
    "storeToken": False,
    "addReadTokenRoleOnCreate": False,
    "authenticateByDefault": False,
    "linkOnly": False,
    "config": {
        "clientId": os.environ["GOOGLE_CLIENT_ID"],
        "clientSecret": os.environ["GOOGLE_CLIENT_SECRET"],
        "syncMode": "IMPORT",
        "hideOnLoginPage": "false",
        "acceptsPromptNoneForwardFromClient": "false",
        "disableUserInfo": "false",
        "filteredByClaim": "false",
        "caseSensitiveOriginalUsername": "false"
    }
}
print(json.dumps(payload))
')

  HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X GET "$KEYCLOAK_URL/admin/realms/$REALM/identity-provider/instances/google" \
    -H "Authorization: Bearer $ADMIN_TOKEN")

  if [ "$HTTP_CODE" = "200" ]; then
    curl -s -X PUT "$KEYCLOAK_URL/admin/realms/$REALM/identity-provider/instances/google" \
      -H "Authorization: Bearer $ADMIN_TOKEN" \
      -H "Content-Type: application/json" \
      -d "$GOOGLE_IDP_PAYLOAD" > /dev/null
    echo "  ↳ Identity Provider 'google' atualizado com sucesso (trustEmail=true, syncMode=IMPORT)."
  else
    curl -s -X POST "$KEYCLOAK_URL/admin/realms/$REALM/identity-provider/instances" \
      -H "Authorization: Bearer $ADMIN_TOKEN" \
      -H "Content-Type: application/json" \
      -d "$GOOGLE_IDP_PAYLOAD" > /dev/null
    echo "  ↳ Identity Provider 'google' criado com sucesso."
  fi
else
  echo "  ℹ️ GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET não definidos (.env ou ambiente). Login tradicional permanece ativo."
fi

echo "=========================================================="
echo "🎉 Concluído com Sucesso!"
echo "Usuários prontos para uso:"
echo "1. Administrador -> Usuário: admin    | Senha: admin123"
echo "2. Cliente       -> Usuário: cliente  | Senha: cliente123"
echo "3. Client BFF    -> backend-api (OIDC Authorization Code + PKCE S256)"
echo "=========================================================="

