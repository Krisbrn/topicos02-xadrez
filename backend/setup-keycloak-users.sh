#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [ -f "$SCRIPT_DIR/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  source "$SCRIPT_DIR/.env"
  set +a
fi

KEYCLOAK_URL="${KEYCLOAK_URL:-http://localhost:8180}"
KEYCLOAK_URL="${KEYCLOAK_URL%/}"
KEYCLOAK_ADMIN="${KEYCLOAK_ADMIN:-admin}"
KEYCLOAK_ADMIN_PASSWORD="${KEYCLOAK_ADMIN_PASSWORD:-admin}"
REALM="${KEYCLOAK_REALM:-xadrez-e-comerce}"

echo "=========================================================="
echo "♟️ Configurando Usuários no Keycloak (Realm: $REALM)"
echo "=========================================================="

# 1. Obter Token de Administrador do Master Realm
echo "1. Obtendo token de administrador do Keycloak..."
AUTH_RESPONSE=$(curl -s -X POST "$KEYCLOAK_URL/realms/master/protocol/openid-connect/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "client_id=admin-cli" \
  --data-urlencode "username=$KEYCLOAK_ADMIN" \
  --data-urlencode "password=$KEYCLOAK_ADMIN_PASSWORD" \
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

# Função auxiliar para executar POST/PUT no Keycloak validando status 2xx
kc_mutate() {
  local METHOD=$1
  local URL=$2
  local PAYLOAD=$3
  local DESCRIPTION=$4

  local RESPONSE
  RESPONSE=$(curl -s -w "\n%{http_code}" -X "$METHOD" "$URL" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d "$PAYLOAD")

  local HTTP_CODE="${RESPONSE##*$'\n'}"
  local BODY="${RESPONSE%$'\n'*}"

  if [[ ! "$HTTP_CODE" =~ ^2[0-9]{2}$ ]]; then
    echo "  ❌ Falha em $DESCRIPTION (HTTP $HTTP_CODE): $BODY"
    exit 1
  fi
}

# 2. Configurar Usuário ADMIN
echo "2. Configurando usuário 'admin@xadrez.com' (Senha: Admin123@)..."
EXISTING_ADMIN=$(curl -s -X GET "$KEYCLOAK_URL/admin/realms/$REALM/users?email=admin@xadrez.com&exact=true" \
  -H "Authorization: Bearer $ADMIN_TOKEN")

ADMIN_ID=$(echo "$EXISTING_ADMIN" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4 || true)

if [ -z "$ADMIN_ID" ]; then
  EXISTING_ADMIN=$(curl -s -X GET "$KEYCLOAK_URL/admin/realms/$REALM/users?username=admin" \
    -H "Authorization: Bearer $ADMIN_TOKEN")
  ADMIN_ID=$(echo "$EXISTING_ADMIN" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4 || true)
fi

if [ -z "$ADMIN_ID" ]; then
  kc_mutate POST "$KEYCLOAK_URL/admin/realms/$REALM/users" '{
      "username": "admin@xadrez.com",
      "email": "admin@xadrez.com",
      "firstName": "Administrador",
      "lastName": "Xeque-Mate",
      "attributes": {"nome": ["Administrador Xeque-Mate"]},
      "enabled": true,
      "emailVerified": true,
      "credentials": [{"type": "password", "value": "Admin123@", "temporary": false}]
    }' "criação do usuário admin@xadrez.com"

  ADMIN_ID=$(curl -s -X GET "$KEYCLOAK_URL/admin/realms/$REALM/users?email=admin@xadrez.com&exact=true" \
    -H "Authorization: Bearer $ADMIN_TOKEN" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)
  echo "  ↳ Usuário 'admin@xadrez.com' criado (ID: $ADMIN_ID)."
else
  # Redefinir senha conforme passwordPolicy do realm (8+ chars, maiúscula, minúscula, dígito e especial)
  kc_mutate PUT "$KEYCLOAK_URL/admin/realms/$REALM/users/$ADMIN_ID/reset-password" \
    '{"type": "password", "value": "Admin123@", "temporary": false}' \
    "redefinição de senha de admin@xadrez.com"
  echo "  ↳ Usuário 'admin@xadrez.com' já existia. Senha redefinida para 'Admin123@'."
fi

assign_realm_role "$ADMIN_ID" "ADMIN"

# 3. Configurar Usuário CLIENTE
echo "3. Configurando usuário 'cliente@xadrez.com' (Senha: Cliente123@)..."
EXISTING_CLIENTE=$(curl -s -X GET "$KEYCLOAK_URL/admin/realms/$REALM/users?email=cliente@xadrez.com&exact=true" \
  -H "Authorization: Bearer $ADMIN_TOKEN")

CLIENTE_ID=$(echo "$EXISTING_CLIENTE" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4 || true)

if [ -z "$CLIENTE_ID" ]; then
  EXISTING_CLIENTE=$(curl -s -X GET "$KEYCLOAK_URL/admin/realms/$REALM/users?username=cliente" \
    -H "Authorization: Bearer $ADMIN_TOKEN")
  CLIENTE_ID=$(echo "$EXISTING_CLIENTE" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4 || true)
fi

if [ -z "$CLIENTE_ID" ]; then
  kc_mutate POST "$KEYCLOAK_URL/admin/realms/$REALM/users" '{
      "username": "cliente@xadrez.com",
      "email": "cliente@xadrez.com",
      "firstName": "Cliente",
      "lastName": "Xeque-Mate",
      "attributes": {"nome": ["Cliente Xeque-Mate"]},
      "enabled": true,
      "emailVerified": true,
      "credentials": [{"type": "password", "value": "Cliente123@", "temporary": false}]
    }' "criação do usuário cliente@xadrez.com"

  CLIENTE_ID=$(curl -s -X GET "$KEYCLOAK_URL/admin/realms/$REALM/users?email=cliente@xadrez.com&exact=true" \
    -H "Authorization: Bearer $ADMIN_TOKEN" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)
  echo "  ↳ Usuário 'cliente@xadrez.com' criado (ID: $CLIENTE_ID)."
else
  # Redefinir senha conforme passwordPolicy do realm
  kc_mutate PUT "$KEYCLOAK_URL/admin/realms/$REALM/users/$CLIENTE_ID/reset-password" \
    '{"type": "password", "value": "Cliente123@", "temporary": false}' \
    "redefinição de senha de cliente@xadrez.com"
  echo "  ↳ Usuário 'cliente@xadrez.com' já existia. Senha redefinida para 'Cliente123@'."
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

  UPDATED_BACKEND_CLIENT=$(FRONTEND_URL="${FRONTEND_URL:-}" python3 -c '
import json, os, sys
client = json.loads(sys.stdin.read())
attrs = client.get("attributes") or {}
attrs["post.logout.redirect.uris"] = "+"
client["attributes"] = attrs
extra_redirects = [
    "http://localhost:8080/*",
    "http://localhost:4200/*",
    "http://localhost:4200",
]
frontend_url = (os.environ.get("FRONTEND_URL") or "").rstrip("/")
if frontend_url:
    extra_redirects.extend([f"{frontend_url}/*", frontend_url])
redirects = list(dict.fromkeys((client.get("redirectUris") or []) + extra_redirects))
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

# 5. Configurar/Atualizar Identity Provider Google e mapper 'google-name-to-nome' via variáveis de ambiente
echo "5. Configurando Identity Provider Google no realm '$REALM'..."
if [ -z "${GOOGLE_CLIENT_ID:-}" ] && [ -n "${ID_DO_CLIENTE:-}" ]; then
  echo "  ⚠️ Detectado ID_DO_CLIENTE no .env em vez de GOOGLE_CLIENT_ID. Renomeie para GOOGLE_CLIENT_ID."
fi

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

  # Garantir mapper OIDC: claim 'name' do Google -> atributo 'nome' do Keycloak
  EXISTING_MAPPERS=$(curl -s -X GET "$KEYCLOAK_URL/admin/realms/$REALM/identity-provider/instances/google/mappers" \
    -H "Authorization: Bearer $ADMIN_TOKEN")

  MAPPER_ID=$(python3 -c '
import json, sys
try:
    mappers = json.loads(sys.stdin.read())
except Exception:
    mappers = []
for m in mappers:
    if m.get("name") == "google-name-to-nome":
        print(m.get("id", ""))
        break
' <<< "$EXISTING_MAPPERS")

  MAPPER_PAYLOAD=$(MAPPER_ID="$MAPPER_ID" python3 -c '
import json, os
payload = {
    "name": "google-name-to-nome",
    "identityProviderAlias": "google",
    "identityProviderMapper": "oidc-user-attribute-idp-mapper",
    "config": {
        "syncMode": "INHERIT",
        "claim": "name",
        "user.attribute": "nome"
    }
}
if os.environ.get("MAPPER_ID"):
    payload["id"] = os.environ["MAPPER_ID"]
print(json.dumps(payload))
')

  if [ -n "$MAPPER_ID" ]; then
    curl -s -X PUT "$KEYCLOAK_URL/admin/realms/$REALM/identity-provider/instances/google/mappers/$MAPPER_ID" \
      -H "Authorization: Bearer $ADMIN_TOKEN" \
      -H "Content-Type: application/json" \
      -d "$MAPPER_PAYLOAD" > /dev/null
    echo "  ↳ Mapper 'google-name-to-nome' atualizado com sucesso."
  else
    curl -s -X POST "$KEYCLOAK_URL/admin/realms/$REALM/identity-provider/instances/google/mappers" \
      -H "Authorization: Bearer $ADMIN_TOKEN" \
      -H "Content-Type: application/json" \
      -d "$MAPPER_PAYLOAD" > /dev/null
    echo "  ↳ Mapper 'google-name-to-nome' criado com sucesso."
  fi
else
  echo "  ℹ️ GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET não definidos (.env ou ambiente). Login tradicional permanece ativo."
fi

# 6. Garantir SMTP (MailHog), tema customizado 'gambito' e idioma PT-BR do realm
echo "6. Verificando SMTP, tema 'gambito' e idioma PT-BR do realm '$REALM'..."
REALM_JSON=$(curl -s -X GET "$KEYCLOAK_URL/admin/realms/$REALM" \
  -H "Authorization: Bearer $ADMIN_TOKEN")

UPDATED_REALM_CONFIG=$(python3 -c '
import json, sys
realm = json.loads(sys.stdin.read())
changed = False

smtp = realm.get("smtpServer") or {}
if smtp.get("host") in (None, "", "host.docker.internal"):
    smtp["host"] = "mailhog"
    smtp["port"] = smtp.get("port") or "1025"
    realm["smtpServer"] = smtp
    changed = True

desired = {
    "displayName": "Gambito Store",
    "loginTheme": "gambito",
    "emailTheme": "gambito",
    "registrationEmailAsUsername": True,
    "rememberMe": False,
    "loginWithEmailAllowed": True,
    "duplicateEmailsAllowed": False,
    "internationalizationEnabled": True,
    "supportedLocales": ["pt-BR"],
    "defaultLocale": "pt-BR",
}
for key, value in desired.items():
    if realm.get(key) != value:
        realm[key] = value
        changed = True

if changed:
    print(json.dumps(realm))
' <<< "$REALM_JSON")

if [ -n "$UPDATED_REALM_CONFIG" ]; then
  curl -s -X PUT "$KEYCLOAK_URL/admin/realms/$REALM" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d "$UPDATED_REALM_CONFIG" > /dev/null
  echo "  ↳ Realm atualizado (e-mail como login, tema 'gambito', idioma 'pt-BR' e SMTP)."
else
  echo "  ↳ Realm já configurado (e-mail como login, tema 'gambito', idioma 'pt-BR' e SMTP)."
fi

# 7. Enxugar User Profile (cadastro pede apenas Nome completo + E-mail; oculta firstName/lastName do usuário final)
echo "7. Atualizando User Profile do realm '$REALM' (apenas 'Nome completo' + 'E-mail' no cadastro)..."
CURRENT_UP=$(curl -s -X GET "$KEYCLOAK_URL/admin/realms/$REALM/users/profile" \
  -H "Authorization: Bearer $ADMIN_TOKEN")

UPDATED_UP=$(python3 -c '
import json, sys
up = json.loads(sys.stdin.read())
attrs = up.get("attributes") or []
by_name = {a.get("name"): a for a in attrs}

if "firstName" in by_name:
    by_name["firstName"]["permissions"] = {"view": ["admin"], "edit": ["admin"]}
    by_name["firstName"].pop("required", None)

if "lastName" in by_name:
    by_name["lastName"]["permissions"] = {"view": ["admin"], "edit": ["admin"]}
    by_name["lastName"].pop("required", None)

nome_attr = by_name.get("nome") or {"name": "nome", "multivalued": False}
nome_attr["displayName"] = "${nome}"
nome_attr["validations"] = {"length": {"min": 2, "max": 120}}
nome_attr["required"] = {"roles": ["user"]}
nome_attr["permissions"] = {"view": ["admin", "user"], "edit": ["admin", "user"]}
nome_attr.setdefault("annotations", {})
nome_attr["multivalued"] = False
by_name["nome"] = nome_attr

ordered_names = ["username", "nome", "email", "firstName", "lastName"]
new_attrs = [by_name[n] for n in ordered_names if n in by_name]
for a in attrs:
    if a.get("name") not in ordered_names:
        new_attrs.append(a)

up["attributes"] = new_attrs
print(json.dumps(up))
' <<< "$CURRENT_UP")

if [ -n "$UPDATED_UP" ]; then
  curl -s -X PUT "$KEYCLOAK_URL/admin/realms/$REALM/users/profile" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d "$UPDATED_UP" > /dev/null
  echo "  ↳ User Profile atualizado (cadastro enxuto: Nome completo, E-mail e Senha)."
fi

echo "=========================================================="
echo "🎉 Concluído com Sucesso!"
echo "Usuários prontos para uso:"
echo "1. Administrador -> E-mail: admin@xadrez.com    | Senha: Admin123@"
echo "2. Cliente       -> E-mail: cliente@xadrez.com  | Senha: Cliente123@"
echo "3. Client BFF    -> backend-api (OIDC Authorization Code + PKCE S256)"
echo "=========================================================="

