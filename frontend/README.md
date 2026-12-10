# ♟️ Gambito Store — Frontend (Angular 22 + Angular Material)

Painel administrativo SPA do e-commerce de xadrez **Gambito Store**, construído com **Angular 22.1** (Standalone Components, Signals, Lazy Loading) e **Angular Material**, integrado ao backend Quarkus via padrão **BFF OIDC** (cookies `HttpOnly`) e upload de imagens S3.

> Documentação completa do projeto:
> - [`../ARQUITETURA_GERAL.md`](../ARQUITETURA_GERAL.md)
> - [`../AUTENTICACAO.md`](../AUTENTICACAO.md)
> - [`../GUIA_FRONTEND_ANGULAR.md`](../GUIA_FRONTEND_ANGULAR.md)
> - [`../MAPA_DE_INTEGRACAO_API.md`](../MAPA_DE_INTEGRACAO_API.md)

---

## 🚀 Executando em Desenvolvimento

> **Pré-requisito:** o backend Quarkus precisa estar em execução em `http://localhost:8080` (junto com a infraestrutura Docker em `backend/docker-compose.yml`). Caso contrário, o proxy de desenvolvimento retornará `ECONNREFUSED` ao encaminhar `/api/**`.

```bash
npm install
npm start
```

- O script `npm start` executa `ng serve --proxy-config proxy.conf.json`.
- A aplicação fica disponível em `http://localhost:4200/`.
- Todas as chamadas a `/api/**` ([`src/environments/environment.ts`](src/environments/environment.ts)) são encaminhadas pelo [`proxy.conf.json`](proxy.conf.json) para `http://localhost:8080/**` (mantendo a comunicação *same-origin* para cookies `HttpOnly`).

---

## 🧪 Testes e Build

```bash
# Executar testes unitários (Vitest)
npm test

# Build de produção (saída em dist/)
npm run build
```

---

## 🐳 Executando com Nginx (Docker — Pavimentação para VPS)

O [`Dockerfile`](Dockerfile) constrói o bundle de produção do Angular e o serve via **Nginx** com [`nginx.conf.template`](nginx.conf.template) (fallback SPA, compressão gzip, limite de upload de `30m`, buffers dimensionados para cookies OIDC `q_session*` e proxy `/api/*` parametrizado por `API_UPSTREAM`).

### Testar localmente substituindo o `ng serve` (porta `4200`)

Com o backend Quarkus em execução no host (`cd backend && ./mvnw quarkus:dev`):

```bash
cd frontend
docker build -t gambito-frontend-nginx .
docker run --rm -p 4200:80 \
  --add-host=host.docker.internal:host-gateway \
  -e API_UPSTREAM=host.docker.internal:8080 \
  gambito-frontend-nginx
```

- Acesse `http://localhost:4200/` (mantém a mesma origem/porta configurada no Keycloak local).
- Em Docker Compose / VPS (com o backend containerizado na mesma rede Docker), basta definir `-e API_UPSTREAM=backend:8080`.
