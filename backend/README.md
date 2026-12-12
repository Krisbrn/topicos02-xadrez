# ♟️ Gambito Store — Backend (Quarkus 3.32.1 + Java 25)

API RESTful e **BFF (Backend for Frontend) OIDC** do e-commerce de xadrez **Gambito Store**, construída com **Quarkus 3.32.1**, **Java 25**, **Hibernate ORM with Panache**, **Keycloak 25.0.2** e **SeaweedFS (S3)**.

> Para visão full-stack e detalhamento arquitetural, consulte:
> - [`../ARQUITETURA_GERAL.md`](../ARQUITETURA_GERAL.md)
> - [`../AUTENTICACAO.md`](../AUTENTICACAO.md)
> - [`../GUIA_BACKEND_JAVA.md`](../GUIA_BACKEND_JAVA.md)
> - [`DECISOES_STORAGE_IMAGENS.md`](DECISOES_STORAGE_IMAGENS.md)
> - [`RFC7807.md`](RFC7807.md)

---

## 🛠️ Infraestrutura Local (Docker Compose)

O backend desabilita DevServices (`quarkus.devservices.enabled=false` e `quarkus.s3.devservices.enabled=false`) e depende dos containers definidos em [`docker-compose.yml`](docker-compose.yml) durante a inicialização (inclusive criação automática do bucket S3 via `@Startup` em `StorageServiceImpl`).

Suba toda a infraestrutura a partir do diretório `backend/`:

```bash
docker compose up -d
```

Serviços iniciados:
- **PostgreSQL 16**: `localhost:5432` (`topicos1` / `123456` / banco `topicos1db`)
- **Keycloak 25.0.2**: `http://localhost:8180` (admin `admin`/`admin`, importa automaticamente [`realm-export.json`](realm-export.json) com o realm `xadrez-e-comerce`)
- **SeaweedFS (S3)**: API S3 em `http://localhost:8333` / Filer UI em `http://localhost:8888` (credenciais em [`docker/seaweedfs/s3.json`](docker/seaweedfs/s3.json))
- **MailHog**: SMTP `1025` / Web UI `http://localhost:8025`

### Provisionar Usuários de Desenvolvimento e Google IdP no Keycloak

Para habilitar o **login com Google**, copie [`.env.example`](.env.example) para `backend/.env` (ignorado pelo Git) e preencha `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` (com Redirect URI `http://localhost:8180/realms/xadrez-e-comerce/broker/google/endpoint` no Google Cloud Console). Em seguida, com o Keycloak já inicializado, execute:

```bash
./setup-keycloak-users.sh
```

Isso garante os usuários de desenvolvimento (`admin@xadrez.com`/`Admin123@` e `cliente@xadrez.com`/`Cliente123@`), `post.logout.redirect.uris` no client `backend-api`, a configuração do Identity Provider `google` + mapper `google-name-to-nome`, o tema `gambito` (`pt-BR`) e o host SMTP `mailhog`.

---

## 🚀 Executando a Aplicação

> **Pré-requisito:** Java 25 instalado (`maven.compiler.release=25`).

### Modo desenvolvimento (live coding)

```bash
./mvnw quarkus:dev
```

- **API / BFF**: `http://localhost:8080`
- **Swagger UI**: `http://localhost:8080/q/swagger-ui`
- **Quarkus Dev UI**: `http://localhost:8080/q/dev/`

### Testes automatizados (H2 em memória, offline)

```bash
./mvnw test
```

### Empacotamento

```bash
./mvnw package
java -jar target/quarkus-app/quarkus-run.jar
```

---

## 🗺️ Mapa de Endpoints

Todos os paths seguem `kebab-case`, organizados em autenticação BFF (`/auth`), administração (`/admin`), área do cliente autenticado (`/me`) e catálogo público (`/cliente`).

### Autenticação BFF OIDC (`/auth`)

A autenticação é centralizada no backend via `quarkus-oidc` (`application-type=hybrid`), orquestrando Authorization Code + PKCE (`S256`) com o Keycloak e gravando cookies criptografados `HttpOnly; SameSite=Lax`, além de aceitar Bearer JWT (Swagger UI / clientes REST). Detalhes em [`../AUTENTICACAO.md`](../AUTENTICACAO.md).

- `GET /auth/me` (`@PermitAll`) — retorna estado da sessão e dados do usuário autenticado
- `GET /auth/providers` (`@PermitAll`) — informa provedores sociais habilitados (`googleEnabled`)
- `GET /auth/login` (`@Authenticated`) — inicia o fluxo OIDC no Keycloak (suporta `?kc_idp_hint=google`) e redireciona pós-login para o frontend (`/admin/pedidos` ou `/`)
- `GET /auth/logout` (nativo `quarkus-oidc`) — encerra cookies de sessão e sessão SSO no Keycloak

### Admin (`/admin`, exige role `ADMIN`)

- `/admin/fabricante`
- `/admin/material`
- `/admin/peca` (+ `PATCH`/`DELETE /admin/peca/{id}/imagem`)
- `/admin/kit-peca` (+ `PATCH`/`DELETE /admin/kit-peca/{id}/imagem`)
- `/admin/tabuleiro` (+ `PATCH`/`DELETE /admin/tabuleiro/{id}/imagem`)
- `/admin/jogo-xadrez` (+ `PATCH`/`DELETE /admin/jogo-xadrez/{id}/imagem`)
- `/admin/relogio` (+ `PATCH`/`DELETE /admin/relogio/{id}/imagem`)
- `/admin/usuarios` (`/promover`, `/remover`)
- `/admin/cupom`
- `/admin/pedidos` (`/status`, `/pagamento/simular-*`)
- `/admin/pagamentos/{id}` (`/estornar`)
- `/admin/utilizadores/{utilizadorId}/enderecos`
- `/admin/lista-desejos`

### Cliente Autenticado (`/me`, exige role `CLIENTE`)

- `/me` e `/me/historico`
- `/me/perfil`
- `/me/enderecos` e `/me/enderecos/{id}`
- `/me/pedidos`, `/me/pedidos/{id}` e `/me/pedidos/{id}/cancelar`
- `/me/pedidos/{idPedido}/pagamento`, `/me/pagamentos` e `/me/pagamentos/{id}`
- `/me/lista-desejos` e `/me/lista-desejos/{jogoId}`

### Catálogo Público, Imagens e Enums (`/cliente`)

- `/cliente/jogo-xadrez` (+ `GET /cliente/jogo-xadrez/{id}/imagem`)
- `/cliente/kit-peca` (+ `GET /cliente/kit-peca/{id}/imagem`)
- `/cliente/tabuleiro` (+ `GET /cliente/tabuleiro/{id}/imagem`)
- `/cliente/relogio` (+ `GET /cliente/relogio/{id}/imagem`)
- `/cliente/peca` (+ `GET /cliente/peca/{id}/imagem`)
- `/cliente/fabricante`
- `/cliente/material`
- Enums: `/cliente/cor`, `/cliente/tipo-peca`, `/cliente/mecanismo`, `/cliente/modo-tempo`

---

## ⚙️ Ambientes e Padrão de Erros

- **Desenvolvimento**: PostgreSQL + Keycloak + SeaweedFS configurados em [`src/main/resources/application.properties`](src/main/resources/application.properties).
- **Testes**: H2 em memória com `app.s3.auto-create-bucket=false` em [`src/test/resources/application.properties`](src/test/resources/application.properties).
- **Erros HTTP**: seguem **Problem Details (RFC 7807)** com `application/problem+json` (`400`, `404`, `422`). Detalhes em [`RFC7807.md`](RFC7807.md).
