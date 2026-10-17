#!/usr/bin/env bash
set -e

KEYCLOAK_URL="http://localhost:8180"
REALM="xadrez-e-comerce"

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

# 4. Configurar Client Público da SPA (frontend-spa) com PKCE S256
echo "4. Configurando client público 'frontend-spa' (Authorization Code + PKCE S256)..."
EXISTING_CLIENT=$(curl -s -X GET "$KEYCLOAK_URL/admin/realms/$REALM/clients?clientId=frontend-spa" \
  -H "Authorization: Bearer $ADMIN_TOKEN")

CLIENT_UUID=$(echo "$EXISTING_CLIENT" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4 || true)

CLIENT_PAYLOAD='{
  "clientId": "frontend-spa",
  "name": "frontend-spa",
  "description": "SPA Angular Administrativa do Xadrez E-Commerce",
  "rootUrl": "http://localhost:4200",
  "baseUrl": "http://localhost:4200",
  "enabled": true,
  "publicClient": true,
  "standardFlowEnabled": true,
  "directAccessGrantsEnabled": true,
  "implicitFlowEnabled": false,
  "serviceAccountsEnabled": false,
  "fullScopeAllowed": true,
  "frontchannelLogout": true,
  "protocol": "openid-connect",
  "redirectUris": ["http://localhost:4200/*", "http://localhost:4200"],
  "webOrigins": ["+", "http://localhost:4200", "*"],
  "attributes": {
    "pkce.code.challenge.method": "S256",
    "post.logout.redirect.uris": "http://localhost:4200/*"
  }
}'

if [ -z "$CLIENT_UUID" ]; then
  curl -s -X POST "$KEYCLOAK_URL/admin/realms/$REALM/clients" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d "$CLIENT_PAYLOAD" > /dev/null
  echo "  ↳ Client 'frontend-spa' criado com sucesso!"
else
  curl -s -X PUT "$KEYCLOAK_URL/admin/realms/$REALM/clients/$CLIENT_UUID" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d "$CLIENT_PAYLOAD" > /dev/null
  echo "  ↳ Client 'frontend-spa' atualizado com sucesso!"
fi

echo "=========================================================="
echo "🎉 Concluído com Sucesso!"
echo "Usuários prontos para uso:"
echo "1. Administrador -> Usuário: admin    | Senha: admin123"
echo "2. Cliente       -> Usuário: cliente  | Senha: cliente123"
echo "3. Client SPA    -> frontend-spa (PKCE S256)"
echo "=========================================================="

