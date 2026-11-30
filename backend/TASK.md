# TASK: Integração de Upload e Exibição de Imagens de Produtos com SeaweedFS (S3) no Backend

> **Status:** Concluída (backend e integração frontend implementados). Consulte [`DECISOES_STORAGE_IMAGENS.md`](DECISOES_STORAGE_IMAGENS.md) para o contrato final adotado (`/admin/{recurso}/{id}/imagem` e `/cliente/{recurso}/{id}/imagem`).

## 1. Escopo e Objetivo
Implementar o armazenamento de imagens de produtos (tabuleiros, peças, relógios) no backend **Java Quarkus** utilizando o **SeaweedFS** (via Docker) como Object Storage compatível com a API S3. O frontend **não** faz parte desta tarefa.

---

## 2. Infraestrutura Local (Docker Compose + SeaweedFS)
1. **Arquivos:** Atualizar o `docker-compose.yml` existente (ou criar um na raiz) adicionando o serviço `seaweedfs` e criar o arquivo `docker/seaweedfs/s3.json`.
2. **Credenciais (`docker/seaweedfs/s3.json`):**
   - Criar identidade `gambito-backend` com `accessKey: "dev-access-key"`, `secretKey: "dev-secret-key"` e ações `["Admin", "Read", "List", "Tagging", "Write"]`.
3. **Configuração do Container (`seaweedfs`):**
   - Imagem: `chrislusf/seaweedfs:latest`
   - Portas: `8333:8333` (S3 API) e `8888:8888` (Filer UI)
   - Comando: `server -dir=/data -s3 -s3.port=8333 -s3.config=/etc/seaweedfs/s3.json`
   - Volumes: `./docker/seaweedfs/s3.json:/etc/seaweedfs/s3.json:ro` e volume persistente `seaweed_data:/data`.

---

## 3. Especificação do Backend (Java / Quarkus)
Antes de alterar o código, inspecione o `pom.xml`, `application.properties`, as entidades JPA de Produto, os DTOs (`record`) e os `Resource` existentes para respeitar a estrutura de pacotes, anotações de segurança (Keycloak) e padrões de erro do projeto.

1. **Dependências (`pom.xml`):**
   - Adicionar `io.quarkiverse.amazonservices:quarkus-amazon-s3` (alinhado ao BOM do Quarkus no projeto).
   - Adicionar `software.amazon.awssdk:url-connection-client`.
2. **Configurações (`application.properties`):**
   - `quarkus.s3.devservices.enabled=false`
   - `quarkus.s3.endpoint-override=http://localhost:8333`
   - `quarkus.s3.path-style-access=true` (Obrigatório para SeaweedFS)
   - `quarkus.s3.aws.region=us-east-1`
   - `quarkus.s3.aws.credentials.type=static`
   - `quarkus.s3.aws.credentials.static-provider.access-key-id=dev-access-key`
   - `quarkus.s3.aws.credentials.static-provider.secret-access-key=dev-secret-key`
   - `quarkus.s3.sync-client.type=url`
   - `app.s3.bucket-name=chess-products`
3. **Camada de Storage (`StorageService`):**
   - Criar bean `@ApplicationScoped` injetando `S3Client`.
   - No `@PostConstruct`, verificar se o bucket `app.s3.bucket-name` existe (`headBucket`); se lançar `NoSuchBucketException`, criá-lo (`createBucket`).
   - Implementar upload (`putObject`) gerando a chave no formato `products/{productId}/{uuid}.{ext}` e retornando essa `objectKey`.
   - Implementar download/stream (`getObject` ou `getObjectAsBytes`) e remoção (`deleteObject`).
4. **Modelo e DTOs:**
   - Persistir **apenas** a chave do objeto (`imageKey`, ex: `products/12/uuid.webp`) na entidade do produto (nunca salvar `http://localhost:8333` no banco).
   - No DTO de resposta (`ProductResponseDTO`), expor a URL relativa ou completa do endpoint de leitura da imagem (ex: `/products/{id}/image`) ou `null` caso o produto não tenha imagem.
5. **Endpoints REST (`ProductResource`):**
   - **Upload (`POST` ou `PATCH` `/products/{id}/image`):**
     - Consumir `MediaType.MULTIPART_FORM_DATA` com `@RestForm("file") FileUpload file`.
     - Validar presença do arquivo, tipo MIME (`image/jpeg`, `image/png`, `image/webp`) e tamanho máximo (ex: 5 MB), retornando `400 Bad Request` se inválido e `404 Not Found` se o produto não existir.
     - Se o produto já possuir uma `imageKey`, remover o arquivo anterior do S3 e atualizar a referência no banco.
     - Aplicar as mesmas restrições de segurança/roles (`@RolesAllowed`) dos endpoints de escrita de produtos existentes.
   - **Leitura (`GET /products/{id}/image`):**
     - Endpoint público (`@PermitAll`) que busca a `imageKey` do produto e retorna os bytes/stream da imagem com o `Content-Type` correto (ou `404 Not Found` se o produto ou a imagem não existir).

---

## 4. Critérios de Aceite
- [x] `docker compose up -d` sobe o SeaweedFS e a aplicação Quarkus cria o bucket `chess-products` automaticamente na inicialização.
- [x] `./mvnw compile` executa sem erros ou warnings de configuração S3.
- [x] Fluxo completo validado (upload multipart em `PATCH /admin/{recurso}/{id}/imagem`, remoção em `DELETE /admin/{recurso}/{id}/imagem` e recuperação em `GET /cliente/{recurso}/{id}/imagem`).
