# ♟️ Arquitetura Geral do Projeto — Gambito Store (Xadrez E-Commerce)

Este documento apresenta a visão macro e arquitetural do sistema **Gambito Store**, cobrindo a infraestrutura Docker, a comunicação entre o **Backend (Java 25 + Quarkus 3.32.1)** e o **Frontend (Angular 22 + Angular Material)**, o fluxo de segurança **BFF OIDC com Keycloak**, o armazenamento de imagens em **SeaweedFS (S3)** e o guia rápido de inicialização.

---

## 📚 Índice da Documentação

A documentação do projeto está organizada nos seguintes arquivos:

1. **[ARQUITETURA_GERAL.md](ARQUITETURA_GERAL.md)** *(este arquivo)* — Visão geral full-stack, infraestrutura Docker, visão resumida de segurança e armazenamento, e guia de execução.
2. **[AUTENTICACAO.md](AUTENTICACAO.md)** — Referência completa da arquitetura de autenticação e autorização (**BFF OIDC** centralizado no Quarkus, PKCE `S256`, cookies `HttpOnly`, Keycloak 25.0.2, Guards e Interceptors Angular).
3. **[GUIA_BACKEND_JAVA.md](GUIA_BACKEND_JAVA.md)** — Detalhamento das camadas do Quarkus, modelagem JPA/Panache, herança polimórfica, regras de negócio, storage de imagens S3 e RFC 7807.
4. **[GUIA_FRONTEND_ANGULAR.md](GUIA_FRONTEND_ANGULAR.md)** — Arquitetura Angular 22 (Standalone + Signals), rotas/guards, interceptors, upload/visualização de imagens, filtros normalizados e CRUDs administrativos.
5. **[MAPA_DE_INTEGRACAO_API.md](MAPA_DE_INTEGRACAO_API.md)** — Matriz de rastreabilidade ponta a ponta (Rota/Componente Angular ➔ Service Frontend ➔ Resource Quarkus ➔ Service Backend ➔ Entidade JPA).
6. **[backend/DECISOES_STORAGE_IMAGENS.md](backend/DECISOES_STORAGE_IMAGENS.md)** — Decisões arquiteturais e contrato HTTP para upload, remoção e leitura de imagens via SeaweedFS (S3).
7. **[backend/RFC7807.md](backend/RFC7807.md)** — Especificação do padrão de erros HTTP (`application/problem+json`).

---

## 🏗️ 1. Visão Macro da Arquitetura

O projeto está dividido em dois diretórios principais na raiz do repositório:
- [`backend/`](backend): API RESTful + BFF OIDC construída com **Quarkus 3.32.1** e **Java 25**.
- [`frontend/`](frontend): SPA Administrativa construída com **Angular 22.1** e **Angular Material**.

```mermaid
flowchart LR
    subgraph Frontend ["Frontend SPA (Angular 22 - :4200)"]
        UI["Componentes Standalone\n(Login, Admin, Em Obras)"]
        GRD["Route Guards +\nprovideAppInitializer"]
        INT["HTTP Interceptors\n(Auth/Cookies, Loading, Error)"]
        PROXY["Angular/Vite Dev Proxy\n(proxy.conf.json: /api -> :8080)"]
        UI --> GRD --> INT --> PROXY
    end

    subgraph Backend ["Backend BFF + API (Quarkus 3.32.1 - :8080)"]
        OIDC["quarkus-oidc (hybrid)\nBFF Auth Code + PKCE\nCookies HttpOnly + Bearer JWT"]
        RES["Resources REST\n(/auth, /admin, /me, /cliente)"]
        SVC["Services + Mappers +\nStorageServiceImpl (@Startup)"]
        PAN["Repositories\n(Hibernate Panache)"]
        OIDC --> RES --> SVC --> PAN
    end

    subgraph Infra ["Infraestrutura Docker (backend/docker-compose.yml)"]
        KC["Keycloak 25.0.2\n(:8180 - OIDC/IdP)"]
        PG[("PostgreSQL 16\n(:5432 - topicos1db)")]
        RD[("Redis 7 (AOF)\n(:6379 - Carrinho)")]
        S3[("SeaweedFS S3\n(:8333 API / :8888 UI)")]
        MH["MailHog\n(:1025 SMTP / :8025 Web)"]
    end

    PROXY -- "1. /api/** + Cookies HttpOnly" --> OIDC
    OIDC <-- "2. OIDC (PKCE + client_secret)\n+ Admin Client M2M" --> KC
    PAN -- "3. Persistência JDBC" --> PG
    SVC -- "4. Carrinho Persistente (TTL 30d)" --> RD
    SVC -- "5. Upload/Download Imagens S3" --> S3
```

---

## 🛠️ 2. Stack Tecnológica

| Camada | Tecnologia / Biblioteca | Versão | Papel no Projeto |
| :--- | :--- | :--- | :--- |
| **Backend Runtime** | Java + Quarkus | Java 25 / Quarkus 3.32.1 | API REST e BFF OIDC (`quarkus-rest`, `quarkus-arc`, `quarkus-oidc`) |
| **Persistência** | Hibernate ORM with Panache | Quarkus BOM | Padrão Repository (`PanacheRepository`), JPA e transações |
| **Banco de Dados** | PostgreSQL (Dev) / H2 (Test) | Postgres 16 | Banco relacional principal e banco em memória para testes |
| **Carrinho Persistente** | RedisDB + Quarkus Redis Client | Redis 7 (`AOF`) / `quarkus-redis-client` | Estado persistente cross-device do carrinho (`gambito:cart:user:{sub}`, TTL deslizante 30d) hidratado ao vivo no PostgreSQL |
| **Object Storage** | SeaweedFS + Quarkus Amazon S3 | `quarkus-amazon-s3` 3.32.1 | Armazenamento compatível com S3 para imagens de produtos (`chess-products`) |
| **Validação & Erros** | Hibernate Validator + RFC 7807 | Jakarta Validation | Bean Validation com respostas padronizadas `application/problem+json` |
| **Segurança & IAM** | Keycloak (OIDC BFF + Admin Client) | 25.0.2 | Identity Provider (`RS256`, PKCE `S256`, Google IdP), roles (`ADMIN`, `CLIENTE`) e gestão de usuários |
| **Documentação API** | SmallRye OpenAPI / Swagger UI | Quarkus BOM | Documentação interativa em `http://localhost:8080/q/swagger-ui` |
| **Frontend Core** | Angular + TypeScript | Angular 22.1 / TS 6.0 | SPA com Standalone Components, Signals, Guards e Lazy Loading |
| **UI Component Lib** | Angular Material + CDK | 22.1.6 | Tabelas paginadas, Sidenav, Dialogs, SnackBars, Forms e Upload de Imagens |
| **Testes** | JUnit 5 + RestAssured (Back) / Vitest (Front) | Surefire 3.5.4 / Vitest 4.0 | Testes integrados de endpoints/serviços no Java e testes unitários no Angular |

---

## 🔐 3. Fluxo de Autenticação e Autorização (BFF OIDC)

A aplicação adota o padrão **BFF (Backend for Frontend) OIDC** centralizado no backend Quarkus (detalhado integralmente em [AUTENTICACAO.md](AUTENTICACAO.md)):

1. **Identity Provider (Keycloak `:8180`)**:
   - **Realm**: `xadrez-e-comerce` (importado automaticamente via [`backend/realm-export.json`](backend/realm-export.json)).
   - **Client Confidencial Único**: `backend-api` (Authorization Code + PKCE `S256`, `client_secret`, Service Account `CLIENT_CREDENTIALS` com `realm-admin` e login social com Google).
   - **Roles do Sistema**:
     - `ADMIN`: Acesso ao painel administrativo (`/admin/**`) e endpoints `/admin/**`.
     - `CLIENTE`: Acesso aos endpoints pessoais `/me/**` (perfil, endereços, pedidos, pagamentos e lista de desejos); no frontend atual é direcionado para `/em-obras`.
2. **Backend BFF (`quarkus.oidc.application-type=hybrid`)**:
   - Orquestra o fluxo OIDC via [`AuthResource`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/resource/AuthResource.java):
     - `GET /auth/me` (`@PermitAll`): informa à SPA o estado atual da sessão e os dados do usuário.
     - `GET /auth/login` (`@Authenticated`): inicia o Authorization Code Flow + PKCE com o Keycloak e redireciona pós-login para `/admin/pedidos` (`ADMIN`) ou `/em-obras` (`CLIENTE`).
     - `GET /auth/logout` (nativo do `quarkus-oidc`): encerra cookies `q_session*`, finaliza a sessão SSO no Keycloak e retorna para `/login`.
   - Grava cookies criptografados **`HttpOnly; SameSite=Lax`** (`q_session*`) com renovação automática de Access Token via Refresh Token no servidor, mantendo suporte a **Bearer JWT** para Swagger UI e clientes REST externos.
3. **Frontend Angular (`:4200`)**:
   - **Não usa `keycloak-js`, não conhece URL/client do Keycloak e não salva tokens em `localStorage`.**
   - Na inicialização, `provideAppInitializer` chama `AuthService.init()` (`GET /api/auth/me`).
   - Os guards (`rootRedirectGuard`, `loginGuard`, `authGuard`, `emObrasGuard`) controlam o acesso entre `/login`, `/admin/**` e `/em-obras`.
   - O [`authInterceptor`](frontend/src/app/core/interceptors/auth.interceptor.ts) envia `withCredentials: true` e `X-Requested-With: XMLHttpRequest` nas chamadas `/api/**` e trata sessões expiradas (`401`/`499`).

---

## 🔄 4. Comunicação Frontend ↔ Backend e Storage de Imagens

### 4.1. Proxy Reverso no Desenvolvimento
Para manter a comunicação **same-origin** em `http://localhost:4200` (essencial para o envio de cookies `HttpOnly; SameSite=Lax`) e evitar conflitos de rotas com o Angular Router, o frontend define `apiUrl: '/api'` em [`frontend/src/environments/environment.ts`](frontend/src/environments/environment.ts) e usa [`frontend/proxy.conf.json`](frontend/proxy.conf.json) para redirecionar `/api/**` para `http://localhost:8080/**` (removendo o prefixo `/api` via `pathRewrite`). O Quarkus também mantém CORS habilitado com `access-control-allow-credentials=true` em [`backend/src/main/resources/application.properties`](backend/src/main/resources/application.properties#L66-L71).

### 4.2. Armazenamento de Imagens (SeaweedFS / S3)
- O backend utiliza **SeaweedFS** (`http://localhost:8333`) via `quarkus-amazon-s3` para armazenar imagens de `JogoXadrez`, `Tabuleiro`, `KitPeca`, `Peca` e `Relogio` no bucket `chess-products`.
- Apenas a chave do objeto (`imageKey`) é persistida no PostgreSQL; os DTOs expõem `imagemUrl` apontando para o endpoint público `GET /cliente/{recurso}/{id}/imagem`.
- Consulte [`backend/DECISOES_STORAGE_IMAGENS.md`](backend/DECISOES_STORAGE_IMAGENS.md) para detalhes completos de validação, cache e remoção.

### 4.3. Tratamento Padronizado de Erros (RFC 7807)
- O backend intercepta exceções (`ConstraintViolationException`, `NotFoundException`, `BadRequestException`) e devolve payloads **Problem Details (RFC 7807)** (`application/problem+json`).
- Erros **HTTP 422** são mapeados diretamente nos campos do `FormGroup` via [`applyServerValidationErrors()`](frontend/src/app/shared/utils/form-error.utils.ts).
- Erros **HTTP 401/499** redirecionam para `/login?expired=true` via [`authInterceptor`](frontend/src/app/core/interceptors/auth.interceptor.ts).
- Erros **400, 403, 404 ou 500** exibem feedback automático via `MatSnackBar` no [`errorInterceptor`](frontend/src/app/core/interceptors/error.interceptor.ts).

---

## 🚀 5. Guia Rápido de Execução (Passo a Passo)

> **Pré-requisitos:** Docker + Docker Compose, **Java 25** (exigido em [`backend/pom.xml`](backend/pom.xml#L11)) e Node.js / npm.

### Passo 1: Subir a Infraestrutura Docker (PostgreSQL, Keycloak, MailHog e SeaweedFS)
No diretório do backend:
```bash
cd backend
docker compose up -d
```
Serviços disponibilizados pelo [`backend/docker-compose.yml`](backend/docker-compose.yml):
- **PostgreSQL 16**: porta `5432` (usuário `topicos1`, senha `123456`, banco `topicos1db`)
- **Redis 7 (AOF)**: porta `6379` (carrinho de compras persistente com volume `redis_data` e `--appendonly yes`)
- **Keycloak 25.0.2**: `http://localhost:8180` (admin: `admin` / `admin`, realm `xadrez-e-comerce`)
- **SeaweedFS (S3)**: API S3 em `http://localhost:8333` / Filer UI em `http://localhost:8888`
- **MailHog**: SMTP `1025` / Web UI `http://localhost:8025` (e-mails transacionais de pedidos/pagamentos via `quarkus-mailer` + eventos CDI `AFTER_SUCCESS` em `NotificacaoEmailServiceImpl`)

> **Importante:** Como `quarkus.devservices.enabled=false` e `quarkus.s3.devservices.enabled=false` estão configurados em [`application.properties`](backend/src/main/resources/application.properties), **PostgreSQL, Keycloak e SeaweedFS precisam estar ativos antes de subir o Quarkus** (inclusive o `StorageServiceImpl` cria/valida o bucket `chess-products` no `@Startup`).

### Passo 2: Garantir Usuários de Desenvolvimento e Logout no Keycloak
Com o container do Keycloak rodando e inicializado, execute:
```bash
cd backend
./setup-keycloak-users.sh
```
Isso configura `post.logout.redirect.uris` no client `backend-api` e garante os usuários de desenvolvimento no realm `xadrez-e-comerce`:
- **Administrador**: e-mail `admin@xadrez.com` | senha `Admin123@` (Role `ADMIN` + `CLIENTE`)
- **Cliente**: e-mail `cliente@xadrez.com` | senha `Cliente123@` (Role `CLIENTE`)

### Passo 3: Iniciar o Backend (Quarkus)
```bash
cd backend
./mvnw quarkus:dev
```
- A API e o BFF ficam disponíveis em `http://localhost:8080`.
- O banco é recriado (`drop-and-create`) e populado automaticamente pelo [`import.sql`](backend/src/main/resources/import.sql).
- **Swagger UI**: `http://localhost:8080/q/swagger-ui`
- **Teste rápido de saúde do BFF**: `curl -i http://localhost:8080/auth/me` (deve retornar `200 OK` com `{"authenticated":false,"user":null}`).

### Passo 4: Iniciar o Frontend (Angular)
Em outro terminal, com o backend já ativo na porta `8080`:
```bash
cd frontend
npm install
npm start
```
- Acesse `http://localhost:4200`.
- Sem sessão ativa, a aplicação redireciona para `/login`. Ao clicar em **"Entrar com Keycloak"**, o usuário autentica via BFF e é direcionado para `/admin/pedidos` (`ADMIN`) ou `/em-obras` (`CLIENTE`).
