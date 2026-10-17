# ♟️ Arquitetura Geral do Projeto — Gambito Store (Xadrez E-Commerce)

Este documento apresenta a visão macro e arquitetural do sistema **Gambito Store**, cobrindo a infraestrutura, a comunicação entre o **Backend (Java 25 + Quarkus)** e o **Frontend (Angular 22 + Angular Material)**, o fluxo de segurança com **Keycloak** e o guia rápido de inicialização.

---

## 📚 Índice dos Arquivos Auxiliares de Documentação

Para facilitar o estudo e a manutenção do projeto, foram criados 4 documentos complementares na raiz do workspace:

1. **[ARQUITETURA_GERAL.md](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/ARQUITETURA_GERAL.md)** *(este arquivo)* — Visão geral full-stack, infraestrutura Docker, segurança OIDC/JWT e guia de execução.
2. **[GUIA_BACKEND_JAVA.md](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/GUIA_BACKEND_JAVA.md)** — Detalhamento das camadas do Quarkus, modelagem JPA/Panache, herança polimórfica, regras de negócio e RFC 7807.
3. **[GUIA_FRONTEND_ANGULAR.md](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/GUIA_FRONTEND_ANGULAR.md)** — Arquitetura Angular 22 (Standalone + Signals), interceptors, filtros normalizados, formulários reativos complexos e CRUDs administrativos.
4. **[MAPA_DE_INTEGRACAO_API.md](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/MAPA_DE_INTEGRACAO_API.md)** — Matriz de rastreabilidade ponta a ponta (Componente Angular ➔ Service Frontend ➔ Resource Quarkus ➔ Service Backend ➔ Entidade JPA).

---

## 🏗️ 1. Visão Macro da Arquitetura

O projeto está dividido em dois diretórios principais na raiz do workspace:
- [`xadrez_e_comerce-main_backend/`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend): API RESTful construída com **Quarkus 3.32.1** e **Java 25**.
- [`xadrez_e_comerce-main_frontend/`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend): SPA Administrativa construída com **Angular 22.1** e **Angular Material**.

```mermaid
flowchart LR
    subgraph Frontend ["Frontend (Angular 22 - :4200)"]
        UI["Componentes Standalone\n(Material Design)"]
        INT["HTTP Interceptors\n(Auth, Loading, Error)"]
        PROXY["Angular Dev Proxy\n(proxy.conf.json)"]
        UI --> INT --> PROXY
    end

    subgraph Infra ["Infraestrutura Docker"]
        KC["Keycloak 25.0.2\n(:8180 - OIDC/JWT)"]
        PG[("PostgreSQL 16\n(:5432 - topicos1db)")]
        MH["MailHog\n(:1025 SMTP / :8025 Web)"]
    end

    subgraph Backend ["Backend (Quarkus 3.32.1 - :8080)"]
        RES["Resources REST\n(/admin, /me, /cliente)"]
        SVC["Services + Mappers\n(Regras de Negócio)"]
        PAN["Repositories\n(Hibernate Panache)"]
        RES --> SVC --> PAN
    end

    UI -- "1. Login Direto (OAuth2 Password Grant)\nou Token Manual" --> KC
    PROXY -- "2. Requisições REST + Bearer Token" --> RES
    RES -- "3. Validação JWT / Admin Client" --> KC
    PAN -- "4. Persistência JDBC" --> PG
```

---

## 🛠️ 2. Stack Tecnológica

| Camada | Tecnologia / Biblioteca | Versão | Papel no Projeto |
| :--- | :--- | :--- | :--- |
| **Backend Runtime** | Java + Quarkus | Java 25 / Quarkus 3.32.1 | Framework principal da API REST (`quarkus-rest`, `quarkus-arc`) |
| **Persistência** | Hibernate ORM with Panache | Quarkus BOM | Padrão Repository (`PanacheRepository`), JPA e transações |
| **Banco de Dados** | PostgreSQL (Dev) / H2 (Test) | Postgres 16 | Banco relacional principal e banco em memória para testes |
| **Validação & Erros** | Hibernate Validator + RFC 7807 | Jakarta Validation | Bean Validation com respostas padronizadas `application/problem+json` |
| **Segurança & IAM** | Keycloak (OIDC + Admin Client) | 25.0.2 | Autenticação JWT, controle de roles (`ADMIN`, `CLIENTE`) e gestão de usuários |
| **Documentação API** | SmallRye OpenAPI / Swagger UI | Quarkus BOM | Documentação interativa em `http://localhost:8080/q/swagger-ui` |
| **Frontend Core** | Angular + TypeScript | Angular 22.1 / TS 6.0 | SPA com Standalone Components, Signals e Lazy Loading |
| **UI Component Lib** | Angular Material + CDK | 22.1.6 | Tabelas paginadas, Sidenav, Dialogs, SnackBars, Forms |
| **Testes** | JUnit 5 + RestAssured (Back) / Vitest (Front) | Surefire 3.5.4 / Vitest 4.0 | Testes integrados de endpoints/serviços no Java e testes unitários no Angular |

---

## 🔐 3. Fluxo de Autenticação e Autorização (Keycloak)

A aplicação **não possui endpoints próprios de login** (`/auth/login`) no backend Java. Toda a emissão de tokens é responsabilidade do **Keycloak**:

1. **Realm e Client**:
   - **Realm**: `xadrez-e-comerce` (importado automaticamente via [`realm-export.json`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/realm-export.json)).
   - **Client ID**: `backend-api` (configurado com secret em [`application.properties`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/resources/application.properties)).
2. **Roles do Sistema**:
   - `ADMIN`: Acesso total aos endpoints `/admin/**` e gerenciamento de catálogo, pedidos, cupons e usuários.
   - `CLIENTE`: Acesso aos endpoints `/me/**` (perfil, endereços, pedidos próprios, pagamentos e lista de desejos).
3. **Como o Frontend se autentica**:
   - O [`AuthService`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/core/services/auth.service.ts) permite obter o token via endpoint OIDC (`POST http://localhost:8180/realms/xadrez-e-comerce/protocol/openid-connect/token`) ou colar manualmente um JWT através do modal **"Configurar Token JWT"** na barra superior do [`AdminLayoutComponent`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/layout/admin-layout/admin-layout.component.ts).
   - O [`authInterceptor`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/core/interceptors/auth.interceptor.ts) injeta automaticamente o cabeçalho `Authorization: Bearer <token>` em todas as requisições para a API Quarkus.

---

## 🔄 4. Comunicação Frontend ↔ Backend

### 4.1. Proxy Reverso no Desenvolvimento
Para evitar problemas de CORS e colisões com as rotas de UI (`/admin/**`) ao recarregar a página (`F5`), o Angular define `apiUrl: '/api'` em [`environment.ts`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/environments/environment.ts) e utiliza o arquivo [`proxy.conf.json`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/proxy.conf.json) para redirecionar apenas chamadas iniciadas em `/api` para `http://localhost:8080` (removendo o prefixo `/api` via `pathRewrite`). Além disso, o Quarkus também possui CORS habilitado em [`application.properties`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/resources/application.properties#L41-L46).

### 4.2. Tratamento Padronizado de Erros (RFC 7807)
- O backend intercepta exceções (`ConstraintViolationException`, `NotFoundException`, `BadRequestException`) e devolve um payload JSON no padrão **Problem Details (RFC 7807)** (`application/problem+json`).
- Quando ocorre erro **HTTP 422 (Validation Error)**, o [`errorInterceptor`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/core/interceptors/error.interceptor.ts) repassa o erro para o componente de formulário, que utiliza [`applyServerValidationErrors()`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/shared/utils/form-error.utils.ts) para marcar os campos específicos do `FormGroup` com a mensagem exata vinda do backend.
- Quando ocorre erro **400, 404 ou 500**, o `errorInterceptor` exibe automaticamente o campo `detail` em um `MatSnackBar` no topo da tela.

---

## 🚀 5. Guia Rápido de Execução (Passo a Passo)

### Passo 1: Subir a Infraestrutura Docker (PostgreSQL, Keycloak e MailHog)
No diretório do backend:
```bash
cd xadrez_e_comerce-main_backend
docker compose up -d
```
- **PostgreSQL**: porta `5432` (usuário `topicos1`, senha `123456`, banco `topicos1db`)
- **Keycloak**: `http://localhost:8180` (admin: `admin` / `admin`)
- **MailHog**: SMTP `1025` / Web UI `http://localhost:8025`

### Passo 2: Criar/Garantir Usuários de Teste no Keycloak
Com o container do Keycloak rodando, execute o script auxiliar:
```bash
cd xadrez_e_comerce-main_backend
./setup-keycloak-users.sh
```
Isso criará/atualizará dois usuários prontos para uso no realm `xadrez-e-comerce`:
- **Administrador**: usuário `admin` | senha `admin123` (Role `ADMIN`)
- **Cliente**: usuário `cliente` | senha `cliente123` (Role `CLIENTE`)

### Passo 3: Iniciar o Backend (Quarkus)
```bash
cd xadrez_e_comerce-main_backend
./mvnw quarkus:dev
```
- A API estará disponível em `http://localhost:8080`.
- O banco será populado automaticamente pelo [`import.sql`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/resources/import.sql) (dezenas de fabricantes, materiais, peças, kits, tabuleiros, relógios digitais/analógicos, jogos completos e cupons).
- **Swagger UI**: `http://localhost:8080/q/swagger-ui`

### Passo 4: Iniciar o Frontend (Angular)
```bash
cd xadrez_e_comerce-main_frontend
npm install
npm start
```
- Acesse `http://localhost:4200` (redireciona automaticamente para `/admin/pedidos`).
