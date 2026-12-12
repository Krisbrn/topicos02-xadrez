# 🔐 Arquitetura de Autenticação e Autorização — Gambito Store (Xadrez E-Commerce)

Este documento descreve a arquitetura de **autenticação**, **autorização (RBAC)**, **gestão de identidade** e **sincronização de usuários** utilizada pelo projeto **Gambito Store**, baseada no padrão **BFF (Backend for Frontend) OIDC** com **comunicação centralizada no backend Quarkus** entre **Angular 22**, **Quarkus 3.32.1** e **Keycloak 25.0.2**.

---

## 🧭 1. Visão Geral da Arquitetura (BFF OIDC Centralizado no Backend)

O projeto adota uma arquitetura de segurança baseada em **OAuth 2.0** e **OpenID Connect (OIDC)** onde **toda a comunicação com o Keycloak é centralizada no backend Quarkus**:

- **Identity Provider (IdP) — Keycloak (`:8180`)**: Única fonte de verdade para credenciais, senhas, sessões SSO, login social (Google), emissão/renovação de tokens JWT (`RS256`) e atribuição de roles (`ADMIN` e `CLIENTE`).
- **Backend API & BFF — Quarkus 3.32.1 (`:8080`)**: Atua em três papéis integrados usando exclusivamente o client confidencial **`backend-api`**:
  1. **BFF OIDC (`quarkus.oidc.application-type=hybrid`)**: Orquestra o fluxo **Authorization Code + PKCE (`S256`)** com `client_secret`, recebe o callback do Keycloak, troca o código por tokens server-to-server, grava cookies de sessão criptografados **`HttpOnly; SameSite=Lax`** (`q_session*`), renova tokens expirados automaticamente via refresh token e realiza RP-Initiated Logout.
  2. **Resource Server (`hybrid`)**: Protege os endpoints REST via `@Authenticated`, `@RolesAllowed("ADMIN")`, `@RolesAllowed("CLIENTE")` e `@PermitAll`, aceitando tanto **cookies de sessão `HttpOnly`** (SPA Angular) quanto **Bearer Token JWT** (Swagger UI / clientes de API).
  3. **Admin Client Machine-to-Machine (`quarkus-keycloak-admin-resteasy-client`)**: Autentica-se no Keycloak via **OAuth 2.0 Client Credentials Grant** (`service-account-backend-api` com role `realm-admin`) para listar usuários, promover/rebaixar administradores, atualizar atributos e excluir contas.
- **Frontend SPA — Angular 22 (`:4200`)**: **Não possui `keycloak-js`, não conhece URL/clientId do Keycloak e não armazena tokens em `localStorage`**. Conversa exclusivamente com `/api/**` (proxy para o Quarkus), consulta a sessão em `GET /api/auth/me`, protege rotas com **Guards** e envia cookies `HttpOnly` via **`HttpInterceptor`**.

```mermaid
flowchart LR
    subgraph User["Usuário (Navegador)"]
        B["Browser\n(Cookies HttpOnly q_session*)"]
    end

    subgraph Frontend["Frontend SPA (Angular 22 - :4200)"]
        INIT["provideAppInitializer\nAuthService.init() -> /api/auth/me"]
        LOGIN["Tela /login\n(Angular Material)"]
        GRD["Route Guards\n(rootRedirect, login, auth, emObras)"]
        INT["authInterceptor\n(withCredentials + X-Requested-With\n+ tratamento 401/499)"]
        PRX["Dev Proxy\n(/api -> :8080)"]
        INIT --> GRD --> INT --> PRX
        GRD --> LOGIN
    end

    subgraph Backend["Backend BFF + API (Quarkus 3.32.1 - :8080)"]
        OIDC["quarkus-oidc (hybrid)\nAuth Code + PKCE + Cookies HttpOnly\n+ Validação Bearer JWT"]
        AUTH["AuthResource\n(/auth/me, /auth/login, /auth/logout)"]
        RBAC["@RolesAllowed\n(ADMIN / CLIENTE / Público)"]
        JIT["UsuarioServiceImpl\n(JIT Provisioning via sub)"]
        ADM["KeycloakAdminService\n(Admin REST Client)"]
        DB[("PostgreSQL 16\nTabela usuario")]
        OIDC --> AUTH
        OIDC --> RBAC --> JIT --> DB
        RBAC --> ADM
    end

    subgraph IdP["Keycloak 25.0.2 (:8180)"]
        REALM["Realm: xadrez-e-comerce\n(RS256 JWT + Google IdP)"]
        C_API["Client Confidencial: backend-api\n(Auth Code + PKCE + Client Credentials)"]
        REALM --- C_API
    end

    B -- "1. Acessa SPA (:4200)" --> INIT
    PRX -- "2. Requisições /api/**\n+ Cookie HttpOnly" --> OIDC
    OIDC <-- "3. Auth Code + PKCE + Token Exchange\n(server-to-server com client_secret)" --> C_API
    ADM -- "4. Client Credentials\n(Gestão de usuários e roles)" --> C_API
```

---

## 🛡️ 2. Configuração do Keycloak (Identity Provider)

O Keycloak sobe via Docker Compose em [`backend/docker-compose.yml`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/backend/docker-compose.yml#L15-L26) (`quay.io/keycloak/keycloak:25.0.2`, `start-dev --import-realm`), importando [`backend/realm-export.json`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/backend/realm-export.json).

### 2.1. Parâmetros do Realm `xadrez-e-comerce`

| Configuração | Valor | Descrição |
| :--- | :--- | :--- |
| **URL Base** | `http://localhost:8180` | Porta mapeada (`8180:8080`) |
| **Realm** | `xadrez-e-comerce` | Isolamento lógico de usuários, clients e roles |
| **Algoritmo de Assinatura** | `RS256` | Chave assimétrica (validada via JWKS pelo Quarkus) |
| **Access Token Lifespan** | `1500s` (25 min) | Renovado automaticamente pelo Quarkus via refresh token |
| **SSO Session Idle / Max** | `1800s` (30 min) / `36000s` (10h) | Expiração da sessão SSO por ociosidade e tempo máximo |
| **Auto-registro e Recuperação** | Habilitados | `registrationAllowed: true`, `registrationEmailAsUsername: true`, `resetPasswordAllowed: true`, `loginWithEmailAllowed: true` (cadastro enxuto: apenas `Nome completo`, `E-mail` e `Senha`, com `firstName`/`lastName` ocultos para o usuário final) |
| **Política de Senha** | Forte (8+ chars) | Mín. 8 caracteres, maiúscula, minúscula, dígito e especial |
| **Tema e Idioma** | `gambito` (`pt-BR` fixo) | `loginTheme` e `emailTheme` nativos (`parent=keycloak`) montados em `/opt/keycloak/themes/gambito`, `displayName: "Gambito Store"`, `supportedLocales: ["pt-BR"]` e `defaultLocale: "pt-BR"` (sem seletor de idioma) |
| **Login Social (IdP)** | Google (`alias: google`) | Habilitado quando `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` estão definidos em `backend/.env` (com mapper `google-name-to-nome` gravando o claim `name` no atributo `nome` e confirmação explícita para vinculação de e-mail existente via MailHog) |

### 2.2. Client Confidencial Único (`backend-api`)

Toda a autenticação da aplicação passa pelo client confidencial **`backend-api`**:

| Propriedade | Configuração |
| :--- | :--- |
| **Tipo** | Confidencial (`publicClient: false`, `clientAuthenticatorType: client-secret`) |
| **Fluxos Habilitados** | Authorization Code (`standardFlowEnabled: true`) com PKCE `S256`, Service Accounts (`CLIENT_CREDENTIALS`), Direct Access Grants (testes/Swagger) |
| **Service Account** | `service-account-backend-api` com client role `realm-admin` (`realm-management`) |
| **Redirect URIs** | `http://localhost:8080/*`, `http://localhost:4200/*`, `http://localhost:4200` |
| **Post-Logout Redirect URIs** | `+` (permite redirecionamento pós-logout para `http://localhost:4200/login`) |
| **Protocol Mapper Customizado** | `nome` (`oidc-usermodel-attribute-mapper` incluído no ID token, Access token e UserInfo) |

### 2.3. Roles do Realm

- **`ADMIN`**: Acesso total ao painel administrativo Angular (`/admin/**`) e a todos os endpoints `/admin/**` da API.
- **`CLIENTE`**: Acesso aos endpoints pessoais `/me/**` (perfil, endereços, pedidos, pagamentos e lista de desejos).
- **`default-roles-xadrez-e-comerce`** *(composta padrão)*: Atribuída automaticamente a todo novo usuário (inclui `CLIENTE`). Por isso, contas `ADMIN` também herdam `CLIENTE`.

### 2.4. Usuários de Desenvolvimento

| Login (E-mail) | Roles | Senha inicial (`realm-export.json`) | Senha após `./setup-keycloak-users.sh` |
| :--- | :--- | :--- | :--- |
| `admin@xadrez.com` | `ADMIN` (+ `CLIENTE`) | `Fedora45@` | `admin123` |
| `cliente@xadrez.com` | `CLIENTE` | `Cliente123@` | `cliente123` |

O script [`backend/setup-keycloak-users.sh`](backend/setup-keycloak-users.sh) configura os usuários de desenvolvimento, garante `post.logout.redirect.uris: "+"` no client `backend-api`, configura o Identity Provider `google` + mapper `google-name-to-nome` a partir de `backend/.env`, mantém o SMTP do realm apontando para `mailhog:1025`, ativa `registrationEmailAsUsername: true` + User Profile enxuto (`Nome completo` + `E-mail`) e garante o tema `gambito` + idioma `pt-BR` no realm.

### 2.5. Configuração do Login Social com Google (Google Cloud Console + `.env`)

1. No **Google Cloud Console** (*APIs & Services → Credentials → OAuth 2.0 Client ID — Web application*):
   - **Authorized JavaScript origins:** `http://localhost:8180`
   - **Authorized redirect URIs:** `http://localhost:8180/realms/xadrez-e-comerce/broker/google/endpoint`
2. Copie [`backend/.env.example`](backend/.env.example) para `backend/.env` (ignorado pelo Git) e defina:
   ```env
   GOOGLE_CLIENT_ID=<seu-client-id>
   GOOGLE_CLIENT_SECRET=<seu-client-secret>
   ```
3. Suba/recrie o container do Keycloak e execute o provisionamento:
   ```bash
   cd backend && docker compose up -d --force-recreate keycloak && ./setup-keycloak-users.sh
   ```
   - O entrypoint [`backend/docker/keycloak/start-keycloak.sh`](backend/docker/keycloak/start-keycloak.sh) injeta as credenciais em `realm-export.json` na inicialização; se ausentes, desabilita o IdP Google preservando o login tradicional.
   - Em contas cujo e-mail já existe no Keycloak, o fluxo `first broker login` mantém a **confirmação explícita** padrão (verificação por e-mail via MailHog em `http://localhost:8025` ou reautenticação por senha).

---

## 🔄 3. Fluxos de Autenticação Ponta a Ponta

### 3.1. Login BFF (Authorization Code + PKCE S256 via Backend)

```mermaid
sequenceDiagram
    autonumber
    actor User as Usuário
    participant SPA as Angular SPA (:4200)
    participant API as Quarkus BFF (:8080 via /api)
    participant KC as Keycloak (:8180)
    participant DB as PostgreSQL

    User->>SPA: Acessa http://localhost:4200
    SPA->>API: GET /api/auth/me (withCredentials + X-Requested-With)
    API-->>SPA: 200 OK { authenticated: false, user: null }
    SPA->>User: rootRedirectGuard redireciona para /login (Angular Material)

    User->>SPA: Clica em "Entrar com Keycloak"
    SPA->>API: Navegação browser -> GET /api/auth/login
    API->>API: quarkus-oidc cria cookie q_auth (state + PKCE S256)
    API-->>User: 302 Redirect -> Keycloak /auth (client_id=backend-api, redirect_uri=http://localhost:4200/api/auth/login)

    User->>KC: Informa credenciais (ou Login com Google)
    KC-->>API: 302 Redirect -> /api/auth/login?code=...&state=...
    API->>KC: POST /token (server-to-server: code + code_verifier + client_secret)
    KC-->>API: id_token + access_token + refresh_token
    API->>API: Grava cookies criptografados HttpOnly (q_session*) e limpa q_auth
    API-->>SPA: 303 See Other -> /admin/pedidos (ADMIN) ou / (CLIENTE)

    SPA->>API: GET /api/auth/me (cookie HttpOnly enviado automaticamente)
    API-->>SPA: 200 OK { authenticated: true, user: { id, username, email, nome, roles } }
    SPA->>API: GET /api/admin/pedidos (cookie HttpOnly)
    API->>DB: Consulta registros
    DB-->>API: Dados
    API-->>SPA: 200 OK (JSON)
```

### 3.2. Renovação Silenciosa, Sessão Expirada e Logout SSO

1. **Renovação Automática no Backend**:
   - Configurada em [`application.properties`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/backend/src/main/resources/application.properties) com `quarkus.oidc.token.refresh-expired=true` e `refresh-token-time-skew=30S`.
   - Sempre que o Access Token dentro do cookie `q_session*` estiver a menos de 30s de expirar, o próprio Quarkus renova com o Keycloak server-to-server e atualiza o cookie `HttpOnly` de forma totalmente transparente para o Angular.
2. **Sessão Expirada em Chamadas XHR (`401` / `499`)**:
   - Como `quarkus.oidc.authentication.java-script-auto-redirect=false` e o [`authInterceptor`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/frontend/src/app/core/interceptors/auth.interceptor.ts) envia `X-Requested-With: XMLHttpRequest`, chamadas AJAX sem sessão válida recebem **`499` / `401`** em vez de um `302` que quebraria por CORS.
   - O `authInterceptor` intercepta `401`/`499`, limpa o estado do `AuthService` e redireciona diretamente para `/api/auth/login` (Keycloak).
3. **Logout Completo (RP-Initiated Logout)**:
   - Ao clicar em **"Sair"**, o `AuthService.logout()` limpa os signals locais e navega para `/api/auth/logout`.
   - O Quarkus (`quarkus.oidc.logout.path=/auth/logout`) apaga os cookies `q_session*` e redireciona para o endpoint `end_session` do Keycloak com `post_logout_redirect_uri=http://localhost:4200/`, encerrando a sessão SSO e devolvendo o usuário à vitrine pública (`/`).
4. **Cancelamento ou Erro no Fluxo OIDC (`error-path`)**:
   - Configurado com `quarkus.oidc.authentication.error-path=${app.frontend.url}/`, qualquer erro ou cancelamento no Google/Keycloak (ex.: `error=access_denied`) retorna diretamente para a vitrine pública (`/`) sem expor página HTTP 401 bruta nem criar loop de redirecionamento.

---

## 💻 4. Arquitetura de Segurança no Frontend (Angular 22)

### 4.1. Inicialização (`provideAppInitializer`) e `AuthService`

- Em [`app.config.ts`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/frontend/src/app/app.config.ts), `provideAppInitializer(() => inject(AuthService).init())` consulta `GET /api/auth/me` antes de ativar as rotas.
- [`AuthService`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/frontend/src/app/core/services/auth.service.ts):
  - Mantém o estado reativo em **Angular Signals** (`authenticatedSignal` e `currentUserSignal`).
  - **Zero acoplamento com Keycloak**: não importa `keycloak-js`, não usa `localStorage` e não manipula tokens JWT.
  - Métodos de navegação BFF: `login()` ➔ `window.location.assign('/api/auth/login')`, `loginWithGoogle()` ➔ `window.location.assign('/api/auth/login?kc_idp_hint=google')`, `logout()` ➔ `window.location.assign('/api/auth/logout')` e `getProviders()` ➔ `GET /api/auth/providers`.

### 4.2. Fluxo Direto de Login (Sem Tela Intermediária)

- Todos os botões **"Entrar"** / **"Acessar Conta"**, ações protegidas (carrinho, favoritos, avaliações) e guards redirecionam diretamente via `AuthService.login()` (`window.location.assign('/api/auth/login')`) para a tela de login do Keycloak (que exibe login com usuário/senha e, quando habilitado, o botão **Google**).
- A rota `/login` não renderiza tela intermediária: é mantida apenas por compatibilidade via `loginGuard` (redireciona anônimos direto ao Keycloak, autenticados para `/admin/pedidos` ou `/`, e retornos com `?error=...` para `/` para evitar loops).

### 4.3. Proteção de Rotas (Guards)

Definidos em [`auth.guard.ts`](frontend/src/app/core/guards/auth.guard.ts) e aplicados em [`app.routes.ts`](frontend/src/app/app.routes.ts):

| Guard | Rota Protegida | Comportamento |
| :--- | :--- | :--- |
| **`loginGuard`** | `/login` | Anônimo sem erro ➔ redireciona direto ao Keycloak (`/api/auth/login`); `?error=...` ➔ `/`; `ADMIN` ➔ `/admin/pedidos`; `CLIENTE` ➔ `/`. |
| **`authGuard`** | `/admin` (`canActivate` e `canActivateChild`) | Anônimo ➔ redireciona direto ao Keycloak; `ADMIN` ➔ permite; sem `ADMIN` ➔ `/`. |
| **`authenticatedGuard`** | Rotas autenticadas gerais | Anônimo ➔ redireciona direto ao Keycloak; qualquer perfil autenticado (`CLIENTE` ou `ADMIN`) ➔ permite. |
| **`customerOnlyGuard`** | `/carrinho`, `/checkout`, `/meus-pedidos/**`, `/lista-desejos`, `/minha-conta` | Anônimo ➔ redireciona direto ao Keycloak; `ADMIN` ➔ `/admin/pedidos` (segregação de funções); `CLIENTE` ➔ permite. |

### 4.4. Interceptors HTTP e Proxy

- **[`authInterceptor`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/frontend/src/app/core/interceptors/auth.interceptor.ts)**:
  - Para requisições destinadas à API (`/api/**`), adiciona `withCredentials: true` e `X-Requested-With: XMLHttpRequest`.
  - Ignora serviços externos (como `viacep.com.br`).
  - Em `401` ou `499` (exceto em `/auth/me`), chama `authService.clearSession()` e redireciona para `/login?expired=true`.
- **[`errorInterceptor`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/frontend/src/app/core/interceptors/error.interceptor.ts)**:
  - Não exibe SnackBar redundante para `401`/`499` (já redirecionados pelo `authInterceptor`) nem para `422` (erros de formulário).
  - Exibe mensagem específica para `403 Forbidden`.
- **Proxy de Desenvolvimento ([`frontend/proxy.conf.json`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/frontend/proxy.conf.json))**:
  - Encaminha `/api/**` para `http://localhost:8080/**` mantendo a comunicação **same-origin** em `http://localhost:4200`, permitindo o tráfego seguro de cookies `HttpOnly; SameSite=Lax`.

---

## ⚙️ 5. Arquitetura de Segurança no Backend (Quarkus 3.32.1)

### 5.1. Configuração OIDC BFF (`application.properties`)

Em [`backend/src/main/resources/application.properties`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/backend/src/main/resources/application.properties#L15-L58):

```properties
# BFF OIDC (hybrid: Cookie HttpOnly para SPA + Bearer JWT para API/Swagger)
quarkus.oidc.auth-server-url=http://localhost:8180/realms/xadrez-e-comerce
quarkus.oidc.client-id=backend-api
quarkus.oidc.application-type=hybrid
quarkus.oidc.credentials.secret=jOMaZxFV2yr83XoTNIwoFnObpn8cRxKf

# Authorization Code Flow + PKCE S256 via proxy Angular (/api -> :8080)
quarkus.oidc.authentication.pkce-required=true
quarkus.oidc.authentication.redirect-path=http://localhost:4200/api/auth/login
quarkus.oidc.authentication.error-path=${app.frontend.url}/
quarkus.oidc.authentication.restore-path-after-redirect=false
quarkus.oidc.authentication.java-script-auto-redirect=false
quarkus.oidc.authentication.forward-params=kc_idp_hint
quarkus.oidc.authentication.cookie-same-site=lax
quarkus.oidc.authentication.cookie-path=/

# Roles extraídas do Access Token + split de cookies + refresh automático
quarkus.oidc.roles.source=accesstoken
quarkus.oidc.token-state-manager.split-tokens=true
quarkus.oidc.token.refresh-expired=true
quarkus.oidc.token.refresh-token-time-skew=30S

# RP-Initiated Logout centralizado
quarkus.oidc.logout.path=/auth/logout
quarkus.oidc.logout.post-logout-path=http://localhost:4200/
app.frontend.url=http://localhost:4200
```

### 5.2. Endpoints BFF de Autenticação ([`AuthResource`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/resource/AuthResource.java))

| Endpoint | Proteção | Função |
| :--- | :--- | :--- |
| **`GET /auth/me`** | `@PermitAll` | Retorna `{ authenticated: boolean, user: AuthUserResponseDTO \| null }` com base na `SecurityIdentity` da sessão atual. |
| **`GET /auth/providers`** | `@PermitAll` | Retorna `{ googleEnabled: boolean }` consultando o status real do Identity Provider `google` no Keycloak (com cache curto em memória). |
| **`GET /auth/login`** | `@Authenticated` | Inicia o Authorization Code Flow + PKCE no Keycloak (aceitando `?kc_idp_hint=google` para redirecionamento direto ao Google); após autenticado, provisiona o usuário local (JIT) e redireciona (`303`) para `/admin/pedidos` (`ADMIN`) ou `/` (`CLIENTE`). |
| **`GET /auth/logout`** | Nativo (`quarkus-oidc`) | Remove cookies `q_session*`, encerra sessão SSO no Keycloak e redireciona para `http://localhost:4200/`. |

### 5.3. Matriz de Autorização dos Endpoints (RBAC)

| Prefixo / Escopo | Role / Regra | Resources | Finalidade |
| :--- | :--- | :--- | :--- |
| **`/auth/**`** | `@PermitAll` (`/me`) / `@Authenticated` (`/login`) | [`AuthResource`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/resource/AuthResource.java) | Sessão BFF, login e logout OIDC centralizados no backend. |
| **`/admin/**`** | `@RolesAllowed("ADMIN")` | `UsuarioResource`, `PedidoResource`, `PagamentoResource`, `CupomDescontoResource`, `EnderecoAdminResource`, `ListaDesejosAdminResource`, `FabricanteResource`, `MaterialAdminResource`, `PecaResource`, `KitPecaResource`, `TabuleiroResource`, `RelogioResource`, `JogoXadrezResource` | Gestão completa do e-commerce, catálogo, pedidos, pagamentos, cupons e usuários. |
| **`/me/**`** | `@RolesAllowed("CLIENTE")` | `MeResource`, `UsuarioCadastroResource`, `MeEnderecoResource`, `MePedidoResource`, `MePagamentoResource`, `MeListaDesejosResource` | Autoatendimento do cliente autenticado (com checagem de ownership por `sub` do JWT). |
| **`/cliente/**`** | Público (`@PermitAll` em imagens) | `JogoXadrezClienteResource`, `KitPecaClienteResource`, `PecaClienteResource`, `TabuleiroClienteResource`, `RelogioClienteResource`, `FabricanteClienteResource`, `MaterialResource`, `CorResource`, `MecanismoResource`, `ModoTempoResource`, `TipoPecaResource` | Vitrine pública (leitura do catálogo e imagens). |
| **`/clientes`** | *(Sem anotação de segurança)* | [`ClienteResource`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/resource/ClienteResource.java) | CRUD legado/auxiliar *(ver seção 7)*. |

### 5.4. Sincronização Just-In-Time (JIT Provisioning) e Ownership

- A tabela local `usuario` ([`Usuario.java`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/Usuario.java)) vincula-se ao Keycloak pelo campo `keycloak_id` (claim `sub`), **sem armazenar senhas**.
- [`UsuarioServiceImpl.obterOuCriarUsuarioLocal()`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/UsuarioServiceImpl.java#L143-L176) provisiona automaticamente o registro local no primeiro acesso a `/me/**` a partir do `JsonWebToken`.
- Todos os endpoints `/me/**` (`MePedidoResource`, `MePagamentoResource`, `EnderecoServiceImpl`, `ListaDesejosServiceImpl`) validam a posse (`recurso.getUsuario().getId().equals(usuario.getId())`), prevenindo IDOR.
- [`KeycloakAdminService`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/KeycloakAdminService.java) usa `CLIENT_CREDENTIALS` para promover/rebaixar administradores (impedindo a remoção do último `ADMIN`), sincronizar o atributo `nome` e excluir contas no Keycloak.

---

## 🧪 6. Estratégia de Testes de Segurança

- **Backend**: Testes integrados JUnit 5 + RestAssured + H2 com `quarkus-test-security` (`@TestSecurity(user = ..., roles = ...)`), incluindo [`AuthResourceTest`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/backend/src/test/java/br/unitins/tp1/xadrez/e/comerce/resource/AuthResourceTest.java) validando sessão anônima, sessão autenticada e redirecionamento pós-login por perfil.
- **Frontend**: Testes unitários Vitest cobrindo [`auth.service.spec.ts`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/frontend/src/app/core/services/auth.service.spec.ts), [`auth.interceptor.spec.ts`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/frontend/src/app/core/interceptors/auth.interceptor.spec.ts) e [`auth.guard.spec.ts`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/frontend/src/app/core/guards/auth.guard.spec.ts).

---

## ⚠️ 7. Pontos de Atenção para Produção (VPS com HTTPS)

1. **Topologia HTTPS em Domínio Único (Caddy + Let's Encrypt)**:
   - O deploy de produção em [`docker-compose.vps.yml`](docker-compose.vps.yml) + [`Caddyfile`](Caddyfile) + [`.env.vps.example`](.env.vps.example) expõe apenas o **Caddy** nas portas `80`/`443` com emissão e renovação automática de certificados TLS:
     - `/` e rotas SPA ➔ `frontend:80` (Nginx)
     - `/api/*` ➔ `backend:8080` (Quarkus BFF, removendo `/api`)
     - `/kc` e `/kc/*` ➔ `keycloak:8080` (`KC_HTTP_RELATIVE_PATH=/kc`, `KC_HOSTNAME=https://<DOMAIN>/kc`, `KC_HOSTNAME_BACKCHANNEL_DYNAMIC=true`, `KC_PROXY_HEADERS=xforwarded`)
   - O Quarkus recebe `QUARKUS_OIDC_AUTHENTICATION_COOKIE_FORCE_SECURE=true`, `QUARKUS_OIDC_AUTHENTICATION_FORCE_REDIRECT_HTTPS_SCHEME=true`, CORS restrito a `https://<DOMAIN>` e backchannel interno via `http://keycloak:8080/kc/realms/xadrez-e-comerce`.
   - Ao habilitar login social com Google em HTTPS, configure no Google Cloud Console:
     - **Authorized JavaScript origins:** `https://<DOMAIN>`
     - **Authorized redirect URIs:** `https://<DOMAIN>/kc/realms/xadrez-e-comerce/broker/google/endpoint`
   - Segredos (`KEYCLOAK_ADMIN_PASSWORD`, `KEYCLOAK_CLIENT_SECRET`, `POSTGRES_PASSWORD`) e credenciais SMTP (`KEYCLOAK_SMTP_*`, `KEYCLOAK_VERIFY_EMAIL`) devem ser definidos exclusivamente em `.env.vps` (ignorado pelo Git).
2. **Volume `keycloak_data` já existente em HTTP**:
   - Como o Keycloak só importa `realm-export.json` na primeira inicialização do volume, ao migrar uma VPS já inicializada em HTTP para HTTPS é necessário recriar o volume `keycloak_data` ou atualizar `Require SSL = external` e `Valid redirect URIs` (`https://<DOMAIN>/*` e `https://<DOMAIN>`) do client `backend-api` pelo console em `https://<DOMAIN>/kc/admin`.

---

## 📂 8. Mapa Rápido de Arquivos Envolvidos

| Camada | Arquivo | Responsabilidade |
| :--- | :--- | :--- |
| **Infra / IdP** | [`backend/docker-compose.yml`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/backend/docker-compose.yml) | Container Keycloak 25.0.2 (`:8180`) + mount do tema `gambito` |
| **Infra / IdP** | [`backend/docker/keycloak/themes/gambito/`](backend/docker/keycloak/themes/gambito/login/theme.properties) | Tema nativo Keycloak (`login` + `email`) alinhado ao visual da Gambito Store e textos em `pt-BR` |
| **Infra / IdP** | [`backend/realm-export.json`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/backend/realm-export.json) | Realm `xadrez-e-comerce`, tema `gambito`, `pt-BR`, roles, client confidencial `backend-api` e Google IdP |
| **Infra / IdP** | [`backend/setup-keycloak-users.sh`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/backend/setup-keycloak-users.sh) | Provisionamento de usuários de dev e `post.logout.redirect.uris` no `backend-api` |
| **Backend** | [`backend/src/main/resources/application.properties`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/backend/src/main/resources/application.properties) | Configuração Quarkus OIDC `hybrid` (BFF), PKCE, refresh automático e logout |
| **Backend** | [`AuthResource.java`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/resource/AuthResource.java) | Endpoints BFF `/auth/me` e `/auth/login` |
| **Backend** | [`KeycloakAdminService.java`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/KeycloakAdminService.java) | Integração M2M (`CLIENT_CREDENTIALS`) com Keycloak Admin API |
| **Backend** | [`UsuarioServiceImpl.java`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/UsuarioServiceImpl.java) | Provisionamento JIT via `JsonWebToken` e gestão de roles/contas |
| **Frontend** | [`frontend/src/environments/environment.ts`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/frontend/src/environments/environment.ts) | Apenas `apiUrl: '/api'` (sem exposição do Keycloak) |
| **Frontend** | [`frontend/src/app/app.config.ts`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/frontend/src/app/app.config.ts) | `provideAppInitializer` chamando `AuthService.init()` e registro de interceptors |
| **Frontend** | [`frontend/src/app/core/services/auth.service.ts`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/frontend/src/app/core/services/auth.service.ts) | Estado de sessão via `/api/auth/me`, `login()` e `logout()` via BFF |
| **Frontend** | [`frontend/src/app/core/interceptors/auth.interceptor.ts`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/frontend/src/app/core/interceptors/auth.interceptor.ts) | `withCredentials: true`, `X-Requested-With` e tratamento de `401`/`499` |
| **Frontend** | [`frontend/src/app/core/guards/auth.guard.ts`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/frontend/src/app/core/guards/auth.guard.ts) | `authGuard`, `rootRedirectGuard`, `emObrasGuard` e `loginGuard` |
| **Frontend** | [`frontend/src/app/features/auth/login/login.component.ts`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/frontend/src/app/features/auth/login/login.component.ts) | Tela de entrada `/login` em Angular Material |
| **Frontend** | [`frontend/src/app/layout/admin-layout/admin-layout.component.ts`](file:///home/leon/Unitins/topicos/chess/topicos02-xadrez/frontend/src/app/layout/admin-layout/admin-layout.component.ts) | Header administrativo com perfil do usuário e logout BFF |
