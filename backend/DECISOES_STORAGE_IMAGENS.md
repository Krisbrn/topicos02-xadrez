# Decisões Arquiteturais — Upload e Exibição de Imagens (SeaweedFS / S3)

Este documento registra as decisões de escopo, nomenclatura, contrato HTTP, persistência e integração com o frontend definidas para a implementação do armazenamento de imagens de produtos no backend **Java Quarkus** utilizando **SeaweedFS (S3)**.

---

## 1. Escopo das Entidades e Prioridade

- **Foco principal:** `JogoXadrez` (produto vendável do catálogo, referenciado em pedidos e lista de desejos).
- **Suporte estendido aos componentes individuais:** também será permitido o upload, exibição e remoção de imagens para os componentes que compõem o jogo:
  - `Tabuleiro`
  - `KitPeca`
  - `Peca`
  - `Relogio` (cobre `RelogioDigital` e `RelogioAnalogico` via herança JPA `JOINED`)
- **Integração com o Frontend Angular:** originalmente prevista para uma etapa posterior, já foi implementada no projeto Angular via proxy `/api` com os componentes compartilhados `ImageUploadComponent`, `ImageThumbnailComponent`, `ImagePreviewDialogComponent` e utilitário `image-url.utils.ts`.

---

## 2. Convenção de Nomenclatura (Português alinhado ao projeto)

Para manter consistência com o restante da API e dos DTOs existentes (`nome`, `preco`, `custoProducao`, `estoqueDisponivel`, `dataCadastro`):

- **Entidades JPA:** armazenar **apenas a chave do objeto no S3** (nunca URL completa ou host como `http://localhost:8333`), no campo `imageKey` mapeado para a coluna `image_key` (nullable).
- **DTOs de resposta (`record`):** expor o campo **`imagemUrl`** (`String`), contendo a URL relativa pública de leitura (ou `null` quando a entidade não possuir imagem cadastrada).
- **Sufixo das rotas REST:** `/imagem`.

---

## 3. Contrato HTTP, Segurança e Chaves no S3

Todas as rotas seguem o padrão já adotado no projeto:
- Escrita em `/admin/*` protegida por `@RolesAllowed("ADMIN")` (Keycloak OIDC).
- Leitura em `/cliente/*` pública com `@PermitAll`, permitindo uso direto em `<img [src]="...">` no Angular sem necessidade de header `Authorization: Bearer`.

| Entidade | Prioridade | Upload (`ADMIN`) | Remoção (`ADMIN`) | Leitura Pública (`@PermitAll`) | Prefixo da Chave no S3 (Bucket `chess-products`) | DTOs Atualizados (`imagemUrl`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`JogoXadrez`** | **Principal** | `PATCH /admin/jogo-xadrez/{id}/imagem` | `DELETE /admin/jogo-xadrez/{id}/imagem` | `GET /cliente/jogo-xadrez/{id}/imagem` | `products/jogo-xadrez/{id}/{uuid}.{ext}` | `JogoXadrezResponseDTO`<br>`JogoXadrezClienteResponseDTO`<br>`JogoXadrezSimplesResponseDTO` |
| **`Tabuleiro`** | Componente | `PATCH /admin/tabuleiro/{id}/imagem` | `DELETE /admin/tabuleiro/{id}/imagem` | `GET /cliente/tabuleiro/{id}/imagem` | `products/tabuleiro/{id}/{uuid}.{ext}` | `TabuleiroResponseDTO`<br>`TabuleiroClienteResponseDTO` |
| **`KitPeca`** | Componente | `PATCH /admin/kit-peca/{id}/imagem` | `DELETE /admin/kit-peca/{id}/imagem` | `GET /cliente/kit-peca/{id}/imagem` | `products/kit-peca/{id}/{uuid}.{ext}` | `KitPecaResponseDTO`<br>`KitPecaClienteResponseDTO` |
| **`Peca`** | Componente | `PATCH /admin/peca/{id}/imagem` | `DELETE /admin/peca/{id}/imagem` | `GET /cliente/peca/{id}/imagem` | `products/peca/{id}/{uuid}.{ext}` | `PecaResponseDTO`<br>`PecaClienteResponseDTO` |
| **`Relogio`** | Componente | `PATCH /admin/relogio/{id}/imagem` | `DELETE /admin/relogio/{id}/imagem` | `GET /cliente/relogio/{id}/imagem` | `products/relogio/{id}/{uuid}.{ext}` | `RelogioResponseDTO`<br>`RelogioClienteResponseDTO` |

> **Observação sobre o prefixo S3:** o segmento da entidade (`jogo-xadrez`, `tabuleiro`, `kit-peca`, `peca`, `relogio`) evita colisão entre IDs numéricos iguais pertencentes a tabelas diferentes no mesmo bucket `chess-products`.

---

## 4. Regras de Validação, Substituição, Exclusão e Erros (RFC 7807)

- **Upload (`PATCH /admin/{recurso}/{id}/imagem`):**
  - `Consumes`: `multipart/form-data` com campo `@RestForm("file") FileUpload file`.
  - **Validações (`400 Bad Request` via `BadRequestException` → `application/problem+json`):**
    - Arquivo obrigatório e não vazio (`size > 0`).
    - Tamanho máximo: **5 MB** (`5 * 1024 * 1024` bytes).
    - Tipos MIME permitidos: `image/jpeg`, `image/png`, `image/webp`. A extensão salva no S3 (`.jpg`, `.png`, `.webp`) será derivada do MIME validado.
  - **Entidade inexistente:** `404 Not Found` via `NotFoundException` → `application/problem+json`.
  - **Substituição segura:** faz upload do novo objeto primeiro, atualiza `imageKey` na entidade e só então remove a chave anterior do S3 (evitando perda da imagem atual caso o upload falhe).
  - **Resposta de sucesso:** `200 OK` retornando o DTO atualizado (com o `imagemUrl` preenchido).
- **Remoção de imagem (`DELETE /admin/{recurso}/{id}/imagem`):**
  - Remove o objeto no S3 (se existir), zera `imageKey` no banco e retorna `204 No Content`.
- **Exclusão da entidade (`DELETE /admin/{recurso}/{id}`):**
  - Ao excluir uma entidade que possua `imageKey`, o objeto correspondente no S3 também é removido para evitar arquivos órfãos.
- **Leitura pública (`GET /cliente/{recurso}/{id}/imagem`):**
  - Os DTOs expõem `imagemUrl` versionada com `?v=<hash12>` (SHA-256 curto da `imageKey` gerado por `ImageUrlUtil`), mudando automaticamente a cada novo upload.
  - Retorna `200 OK` com os bytes da imagem, `Content-Type`, `Content-Length`, `ETag` e `X-Content-Type-Options: nosniff`.
  - Quando `?v=` corresponde à versão atual da `imageKey` (ou em fotos imutáveis de avaliação), responde `Cache-Control: public, max-age=31536000, immutable`; sem `?v=` ou com `?v=` obsoleto, responde `Cache-Control: no-cache` para evitar cache envenenado.
  - Avalia `If-None-Match` (`Request.evaluatePreconditions`) e retorna `304 Not Modified` sem corpo quando o `ETag` coincide.
  - Retorna `404 Not Found` (RFC 7807) se a entidade não existir, se `imageKey` for `null` ou se o objeto não for encontrado no S3.

---

## 5. Infraestrutura Local (Docker + SeaweedFS) e Testes

- **SeaweedFS (`docker-compose.yml` + `docker/seaweedfs/s3.json`):**
  - Serviço `seaweedfs` (`container_name: seaweedfs-xadrez`, imagem `chrislusf/seaweedfs:latest`).
  - Portas `8333:8333` (S3 API) e `8888:8888` (Filer UI), volume persistente `seaweed_data:/data`.
  - Identidade `gambito-backend` com `accessKey: "dev-access-key"`, `secretKey: "dev-secret-key"` e ações `["Admin", "Read", "List", "Tagging", "Write"]`.
- **Quarkus S3 (`pom.xml` + `application.properties`):**
  - Importar `io.quarkus.platform:quarkus-amazon-services-bom` alinhado à versão `3.32.1` do projeto.
  - Adicionar `io.quarkiverse.amazonservices:quarkus-amazon-s3` e `software.amazon.awssdk:url-connection-client`.
  - `StorageServiceImpl` anotado com `@ApplicationScoped` e `@Startup` para garantir a criação automática do bucket `chess-products` na inicialização via `@PostConstruct` (`headBucket` → `createBucket` em `NoSuchBucketException`).
  - Flag `app.s3.auto-create-bucket=true` em `src/main/resources/application.properties` e `false` em `src/test/resources/application.properties`, preservando a execução offline da suíte `@QuarkusTest`.

---

## 6. Integração no Frontend Angular (Implementada)

- O DTO retorna caminho relativo versionado, ex.: `"/cliente/jogo-xadrez/1/imagem?v=9f86d081884c"`.
- No Angular, com `environment.apiUrl = '/api'` (via `proxy.conf.json`), o utilitário `frontend/src/app/shared/utils/image-url.utils.ts` resolve `imagemUrl` para `/api/cliente/jogo-xadrez/1/imagem?v=...` (usando `&cb=` se um cache-buster adicional for informado) e `ProductImagePlaceholderComponent` exibe skeleton shimmer + `decoding="async"` + fade-in no `(load)` (com `loading="eager"` e `fetchpriority="high"` na variante `detail`).
- No upload administrativo, o `HttpClient` envia `FormData` com o campo `file` para `PATCH /api/admin/{recurso}/${id}/imagem`; o `authInterceptor` envia os cookies de sessão `HttpOnly` (`withCredentials: true`) e o header `X-Requested-With: XMLHttpRequest` sem interferir no boundary do `multipart/form-data`.
- O `CORS` do backend permite `PATCH`, `DELETE`, `GET` e `POST` com credenciais (`access-control-allow-credentials=true`) a partir de `http://localhost:4200`.
