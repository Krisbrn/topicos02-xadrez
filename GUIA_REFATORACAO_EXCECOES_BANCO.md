# 🛡️ Guia de Diagnóstico e Refatoração — Tratamento de Exceções de Banco de Dados no Quarkus

Este documento consolida o diagnóstico técnico do projeto **Gambito Store** (Backend **Java 25 + Quarkus 3.32.1 + Hibernate ORM/Panache + PostgreSQL 16 + Redis 7** e Frontend **Angular 22**) sobre como erros de banco de dados são tratados hoje, como trafegam até a interface do usuário, quais impactos geram em segurança, integridade e UX, e apresenta um **guia completo de refatoração utilizando recursos nativos do Quarkus REST**.

---

## 📋 Índice

1. [Diagnóstico do Estado Atual (Backend)](#1-diagnóstico-do-estado-atual-backend)
2. [Transmissão e Tratamento de Erros no Frontend (Angular)](#2-transmissão-e-tratamento-de-erros-no-frontend-angular)
3. [Matriz de Erros de Banco de Dados e seus Impactos](#3-matriz-de-erros-de-banco-de-dados-e-seus-impactos)
4. [Recursos do Framework Quarkus para Exceções de Banco](#4-recursos-do-framework-quarkus-para-exceções-de-banco)
5. [Arquitetura Alvo e Guia Prático de Refatoração](#5-arquitetura-alvo-e-guia-prático-de-refatoração)
6. [Ajustes Complementares no Domínio, Transações e Frontend](#6-ajustes-complementares-no-domínio-transações-e-frontend)
7. [Estratégia de Testes (PostgreSQL, H2 e Contrato RFC 7807)](#7-estratégia-de-testes-postgresql-h2-e-contrato-rfc-7807)
8. [Roadmap de Execução (Checklist de Refatoração)](#8-roadmap-de-execução-checklist-de-refatoração)

---

## 1. Diagnóstico do Estado Atual (Backend)

O backend adota o padrão **Problem Details for HTTP APIs (RFC 7807)** (`application/problem+json`), documentado em [`backend/RFC7807.md`](backend/RFC7807.md). Contudo, a implementação atual cobre **apenas 3 exceções de alto nível** e não possui nenhuma camada dedicada a erros de persistência, transações JTA, JDBC ou fallback global.

### 1.1. Mapeadores Existentes

Hoje existem somente 3 classes em `br.unitins.tp1.xadrez.e.comerce.exception.mapper`:

| Mapeador | Exceção Capturada | HTTP Retornado | Limitações Identificadas |
| :--- | :--- | :---: | :--- |
| [`ConstraintViolationExceptionMapper`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/exception/mapper/ConstraintViolationExceptionMapper.java) | `jakarta.validation.ConstraintViolationException` | `422` | Captura **apenas Bean Validation**, nunca `org.hibernate.exception.ConstraintViolationException`. Além disso, usa `.distinct()` sobre `FieldError`, que não implementa `equals`/`hashCode` (deduplicação ineficaz). |
| [`BadRequestExceptionMapper`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/exception/mapper/BadRequestExceptionMapper.java) | `jakarta.ws.rs.BadRequestException` | `400` | Usa URI placeholder (`https://example.com/problems/bad-request`). |
| [`NotFoundExceptionMapper`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/exception/mapper/NotFoundExceptionMapper.java) | `jakarta.ws.rs.NotFoundException` | `404` | Não captura `jakarta.persistence.EntityNotFoundException`. |

**Lacunas críticas na camada de mapeamento:**
- **Zero** mappers para `PersistenceException`, `RollbackException`, `ArcUndeclaredThrowableException`, `JDBCException`, `org.hibernate.exception.ConstraintViolationException`, `OptimisticLockException`, `PessimisticLockException`, `SQLException` ou `DataException`.
- **Zero** mapper para `jakarta.ws.rs.WebApplicationException`.
- **Zero** mapper de fallback (`Throwable` / `Exception`) para sanitizar erros `500` inesperados.

### 1.2. Pontos Vulneráveis e Antipatterns Mapeados no Código

Uma varredura completa em `model/`, `DTO/`, `repository/`, `service/` e `resource/` revelou os seguintes problemas concretos:

#### A. Único tratamento manual de `PersistenceException` no projeto (e com falha de precisão)
- Em [`UsuarioServiceImpl.obterOuCriarUsuarioLocal()`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/UsuarioServiceImpl.java#L168-L187), há um `try/catch` sobre `QuarkusTransaction.requiringNew()` para lidar com criação concorrente de usuário.
- **Problema:** O método auxiliar [`isConstraintViolation(Throwable)`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/UsuarioServiceImpl.java#L250-L260) retorna `true` para **qualquer** `PersistenceException` na cadeia de causas — e o bloco `catch (PersistenceException ex)` na linha 178 engole silenciosamente qualquer falha JPA (inclusive queda de conexão com o banco, timeout ou violação de `NOT NULL`), tentando recarregar e podendo retornar uma entidade não persistida (`criado` sem `id`).

#### B. Uso de `WebApplicationException(mensagem, status)` sem `ExceptionMapper` (perda silenciosa de mensagens)
Há **18+ ocorrências** de `throw new WebApplicationException("...", Response.Status.XXX)` em:
- [`RedisCarrinhoStore.java`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/repository/RedisCarrinhoStore.java#L165-L170) (`503 Service Unavailable` quando o Redis cai)
- [`PagamentoServiceImpl.java`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/PagamentoServiceImpl.java#L90) (`409 Conflict` e `400 Bad Request`)
- [`PedidoServiceImpl.java`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/PedidoServiceImpl.java#L99) (`412 Precondition Failed` e `400 Bad Request`)
- [`UsuarioServiceImpl.java`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/UsuarioServiceImpl.java#L353-L404) (`400` e `500`)
- [`CarrinhoServiceImpl.java`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/CarrinhoServiceImpl.java#L233) (`401`)
- [`KeycloakAdminService.java`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/KeycloakAdminService.java#L36)

> **Comportamento real no Quarkus REST:** O construtor `new WebApplicationException(String message, Response.Status status)` define apenas o status HTTP na `Response` interna — a `message` fica somente no `Throwable.getMessage()` e **não vai no corpo da resposta HTTP**. Sem um mapper para `WebApplicationException`, o backend devolve **corpo vazio** (fora do padrão RFC 7807) e o frontend perde completamente a mensagem de negócio!

#### C. Risco de corrupção distribuída (*split-brain*) entre PostgreSQL e Keycloak
1. **[`UsuarioServiceImpl.delete(String)`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/UsuarioServiceImpl.java#L319-L332):**
   - Deleta o usuário no **Keycloak primeiro** (linha 328) e só depois chama `repository.delete(usuario)` (linha 331).
   - `Usuario` é referenciado por `Pedido`, `Endereco` e `ListaDesejos` sem `cascade = REMOVE`. Se o usuário possuir qualquer pedido ou endereço, o PostgreSQL dispara **Foreign Key Violation (`23503`)** no commit, faz rollback no banco, devolve HTTP 500 — **mas o usuário já foi excluído permanentemente no Keycloak**.
2. **[`UsuarioServiceImpl.atualizarPerfil(UsuarioPerfilUpdateDTO)`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/UsuarioServiceImpl.java#L290-L310):**
   - `Usuario.cpf` possui `@Column(length = 20, unique = true)` ([`Usuario.java`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/Usuario.java#L30)).
   - O método não verifica unicidade de CPF, atualiza o nome no **Keycloak primeiro** (linha 299) e só no commit da transação o PostgreSQL acusa **Unique Violation (`23505`)**, gerando HTTP 500 e deixando Keycloak dessincronizado.

#### D. Restrições de banco sem proteção na aplicação ou divergentes da validação de entrada
| Entidade / Arquivo | Restrição no Banco (JPA) | Problema Atual | Erro SQL Esperado |
| :--- | :--- | :--- | :--- |
| [`CupomDesconto`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/CupomDesconto.java#L20-L23) + [`CupomDescontoRequestDTO`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/DTO/CupomDescontoRequestDTO.java) | `tipo` é `nullable = false`; `codigo` é `length = 100, unique = true` | DTO não tem `@NotNull` em `tipo` nem `@Size(max = 100)` em `codigo`. [`CupomDescontoServiceImpl`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/CupomDescontoServiceImpl.java#L38-L55) não valida duplicidade de `codigo` (inclusive com cupons que sofreram `softDelete()`). | `23502` (`NOT NULL`), `22001` (truncamento), `23505` (`UNIQUE`) ➔ **HTTP 500** |
| [`Pedido`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/Pedido.java#L41-L48) + [`PedidoServiceImpl.delete`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/PedidoServiceImpl.java#L255-L263) | FKs em `pedido_item.pedido_id` e `pagamento.pedido_id` sem cascade | Hard delete (`repository.delete(pedido)`) falha sempre que houver itens ou pagamento. | `23503` (`FOREIGN KEY`) ➔ **HTTP 500** |
| [`Cliente`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/Cliente.java#L17) + [`Tema`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/Tema.java#L11-L14) | `cliente.cpf`, `tema.nome`, `tema.slug` são `unique = true` | Validação apenas via *check-then-act* no Service; requisições concorrentes ultrapassam o `SELECT` e colidem no `INSERT/UPDATE`. | `23505` (`UNIQUE`) ➔ **HTTP 500** |
| [`ListaDesejos`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/ListaDesejos.java#L18) + [`ListaDesejosServiceImpl.findMyLista`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/ListaDesejosServiceImpl.java#L45-L61) | `@OneToOne` em `usuario_id` (unique) | Criação preguiçosa sem isolamento `REQUIRES_NEW` ou tratamento de conflito; duas abas simultâneas colidem no primeiro acesso. | `23505` (`UNIQUE`) ➔ **HTTP 500** |
| [`Pagamento`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/Pagamento.java#L33) + [`PagamentoServiceImpl.processarPagamento`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/PagamentoServiceImpl.java#L237-L257) | `@OneToOne` em `pedido_id` (unique) | Duplo clique ou requisições paralelas de pagamento podem burlar o `findByPedidoId` e falhar no `INSERT`. | `23505` (`UNIQUE`) ➔ **HTTP 500** |
| [`JogoXadrez`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/JogoXadrez.java#L22) + [`PedidoServiceImpl.create`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/PedidoServiceImpl.java#L155-L161) | Sem `@Version` nem lock pessimista | Baixa concorrente de `estoqueDisponivel` sofre *lost update* / overselling (e `CupomDesconto.usosRealizados` idem). | Inconsistência silenciosa (ou `OptimisticLockException` após introdução de `@Version`) |

#### E. Ausência de nomes explícitos nas constraints JPA
Nenhuma entidade define `@UniqueConstraint(name = "uk_...")` ou `@ForeignKey(name = "fk_...")`. O Hibernate gera nomes aleatórios com hash (ex.: `uk_8s7df9g8h7j6k5l4`), impossibilitando traduzir com confiabilidade qual campo ou relacionamento violou a regra no PostgreSQL ou no H2.

#### F. `@Transactional` duplicado ou posicionado na camada Resource
Vários Resources anotam métodos com `@Transactional` (ex.: [`CupomDescontoResource`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/resource/CupomDescontoResource.java#L50), [`TemaResource`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/resource/TemaResource.java#L59), [`MaterialAdminResource`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/resource/MaterialAdminResource.java#L62), [`UsuarioCadastroResource`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/resource/UsuarioCadastroResource.java#L29)), enquanto alguns Services (`CupomDescontoServiceImpl.create/update`) não possuem `@Transactional`.
- **Consequência técnica no Quarkus:** O Hibernate adia o `INSERT`/`UPDATE`/`DELETE` para o momento do **commit da transação** (após o método do Resource retornar). Quando o banco falha no commit, o Narayana JTA e o ArC encapsulam a exceção original em **`io.quarkus.arc.ArcUndeclaredThrowableException` ➔ `jakarta.transaction.RollbackException` ➔ `jakarta.persistence.PersistenceException` ➔ `org.hibernate.exception.*` ➔ `PSQLException`**.

---

## 2. Transmissão e Tratamento de Erros no Frontend (Angular)

### 2.1. Fluxo Atual de Ponta a Ponta

```mermaid
flowchart TD
    DB[("PostgreSQL 16 / Redis 7")] -->|"SQLState 23505 / 23503 / 08xxx"| HIB["Hibernate ORM + Narayana JTA"]
    HIB -->|"ArcUndeclaredThrowableException -> RollbackException -> PersistenceException"| QR["Quarkus REST (Sem Mapper para DB)"]
    QR -->|"HTTP 500 (JSON padrão Quarkus 'details'/'stack' ou HTML)"| PROXY["Proxy /api"]
    SVC["Service lança WebApplicationException(msg, 409/503)"] -->|"Sem Mapper: HTTP 409/503 com BODY VAZIO"| PROXY
    PROXY --> AUTH["authInterceptor (401/499)"]
    AUTH --> ERR["errorInterceptor (MatSnackBar)"]
    ERR -->|"problem.detail existe? NÃO"| FALLBACK{"error.error é string?"}
    FALLBACK -->|"Sim (HTML/texto Quarkus)"| LEAK["Exibe HTML/erro bruto no SnackBar!"]
    FALLBACK -->|"Não (JSON {details, stack} ou body vazio)"| TECH["Exibe error.message do Angular:\n'Http failure response for /api/...: 500 Internal Server Error'"]
```

### 2.2. Análise do [`errorInterceptor`](frontend/src/app/core/interceptors/error.interceptor.ts) e Componentes

No frontend Angular 22, todas as chamadas HTTP passam pela cadeia `[authInterceptor, loadingInterceptor, errorInterceptor]` ([`app.config.ts`](frontend/src/app/app.config.ts#L33)).

```ts
// frontend/src/app/core/interceptors/error.interceptor.ts (linhas 20-29)
let message = 'Ocorreu um erro inesperado na requisição.';
if (error.status === 403) {
  message = 'Você não tem permissão para executar esta ação.';
} else if (problem && problem.detail) {
  message = problem.detail;
} else if (error.error && typeof error.error === 'string') {
  message = error.error;
} else if (error.message) {
  message = error.message;
}
```

**O que acontece na prática quando ocorre um erro de banco de dados:**

1. **Quarkus em modo Dev (`%dev`) com erro 500 não mapeado:**
   - Se o cliente aceita JSON, o Quarkus devolve `{ "details": "Error id ...: org.hibernate.exception.ConstraintViolationException: ...", "stack": "..." }`. Repare na divergência de contrato: o Quarkus usa **`details` (plural)**, enquanto `ProblemDetails` espera **`detail` (singular)**. O `errorInterceptor` ignora `problem.detail` e cai em `error.message`, exibindo a string técnica do Angular: `"Http failure response for http://localhost:4200/api/...: 500 Internal Server Error"`.
   - Se a resposta vier como texto/HTML (`text/plain` ou `text/html`), `typeof error.error === 'string'` é verdadeiro e **o conteúdo bruto/HTML é injetado diretamente no `MatSnackBar`**.
2. **`WebApplicationException` com status 409, 412 ou 503 (ex.: Redis fora do ar ou pagamento duplicado):**
   - Como o corpo da resposta vem vazio, `problem?.detail` é `undefined`. O usuário vê `"Http failure response for http://localhost:4200/api/me/carrinho: 503 Service Unavailable"` em vez de `"Serviço de carrinho temporariamente indisponível. Tente novamente em instantes."`.
3. **Bug de mapeamento de validação no Checkout:**
   - Em [`checkout.component.ts`](frontend/src/app/features/checkout/checkout.component.ts#L229-L231) e [`checkout.component.ts`](frontend/src/app/features/checkout/checkout.component.ts#L291-L293), o código chama `applyServerValidationErrors(this.perfilForm, err)` passando o `HttpErrorResponse` inteiro em vez de `err.error` (`ProblemDetails`), impedindo que erros de campo cheguem aos controles do formulário.
4. **Duplicação de SnackBars:**
   - Componentes como [`cliente-form.component.ts`](frontend/src/app/features/cliente/cliente-form/cliente-form.component.ts#L197-L227) e [`jogo-xadrez-list.component.ts`](frontend/src/app/features/jogo-xadrez/jogo-xadrez-list/jogo-xadrez-list.component.ts#L201-L212) abrem um segundo `MatSnackBar` manualmente no callback `error`, sobrescrevendo imediatamente o `MatSnackBar` já disparado pelo `errorInterceptor`.
5. **Ausência de diferenciação semântica de status:**
   - O frontend não distingue `status === 0` (backend/rede inacessível), `409 Conflict` (duplicidade/concorrência — que poderia destacar o campo no formulário), `503 Service Unavailable` (banco/Redis indisponível — ação de tentar novamente) e `500 Internal Server Error` (erro inesperado com código de rastreio `errorId`).

---

## 3. Matriz de Erros de Banco de Dados e seus Impactos

A tabela abaixo classifica os principais erros de banco de dados (PostgreSQL 16 em dev/prod, H2 nos testes e Redis 7 no carrinho), como eles surgem no Hibernate/Quarkus, o impacto no sistema e o mapeamento HTTP alvo.

| Categoria | Exceção Hibernate / JPA | SQLState (ANSI / PG) | Onde Pode Ocorrer no Projeto | Impacto Atual (Sem Refatoração) | HTTP Alvo & Ação Recomendada |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Violação de Unicidade (`UNIQUE`)** | `org.hibernate.exception.ConstraintViolationException` | `23505` | `usuario` (`email`, `keycloak_id`, `cpf`), `cliente` (`cpf`), `cupom_desconto` (`codigo`), `tema` (`nome`, `slug`), `pagamento` (`pedido_id`), `lista_desejos` (`usuario_id`) | HTTP 500; em `UsuarioServiceImpl.atualizarPerfil` causa dessincronização com Keycloak; expõe nome de constraint/valor em logs/dev; UX confusa. | **`409 Conflict`** com mensagem amigável por constraint e opcionalmente `errors: [{field, message}]` |
| **Violação de Chave Estrangeira (`FK`)** | `org.hibernate.exception.ConstraintViolationException` | `23503` | `UsuarioServiceImpl.delete` (usuário com pedidos/endereços), `PedidoServiceImpl.delete` (pedido com itens/pagamento), `INSERT` com ID relacionado inexistente | HTTP 500; em `UsuarioServiceImpl.delete` provoca **split-brain** (apaga no Keycloak e mantém no PostgreSQL). | **`409 Conflict`** (em `DELETE` de registro referenciado) ou **`422` / `400`** (em `INSERT`/`UPDATE` com referência inválida) |
| **Violação de `NOT NULL` / `CHECK`** | `ConstraintViolationException` / `PropertyValueException` | `23502` / `23514` | `CupomDescontoRequestDTO` com `tipo = null`; inserções diretas ou falhas de validação DTO vs Entity | HTTP 500 sem indicar qual campo falhou; contrato da API parece quebrado. | **`422 Unprocessable Entity`** (e corrigir DTO com Bean Validation) |
| **Truncamento / Tipo de Dado** | `org.hibernate.exception.DataException` | `22001` (tamanho), `22003` (overflow), `22P02` (sintaxe) | `CupomDesconto.codigo` > 100 chars; valores `BigDecimal`/inteiros fora do range | HTTP 500; possível vazamento do tamanho exato da coluna SQL em modo dev. | **`400 Bad Request`** ou **`422 Unprocessable Entity`** |
| **Concorrência / Lock Otimista** | `jakarta.persistence.OptimisticLockException` / `StaleObjectStateException` | N/A (Hibernate `@Version`) | Checkout concorrente baixando `JogoXadrez.estoqueDisponivel`; incremento de `CupomDesconto.usosRealizados`; edições simultâneas no admin | Hoje inexistente (risco de **overselling** / estoque negativo); ao adotar `@Version`, sem mapper geraria HTTP 500. | **`409 Conflict`** ("Os dados foram alterados por outra operação. Recarregue e tente novamente.") |
| **Deadlock / Falha de Serialização** | `LockAcquisitionException` / `PessimisticLockException` | `40P01` / `40001` | Checkout concorrente com múltiplos itens (`PedidoItem`) em ordens distintas de `jogo_id` | HTTP 500 intermitente; transação abortada sem orientação de retentativa. | **`409 Conflict`** ou **`503 Service Unavailable`** com header `Retry-After` |
| **Lock Timeout / Query Timeout** | `jakarta.persistence.LockTimeoutException` / `QueryTimeoutException` | `55P03` / `57014` | Consultas pesadas ou linhas bloqueadas por transações longas | Requisição trava até timeout HTTP e retorna 500 genérico. | **`504 Gateway Timeout`** (query timeout) ou **`503 Service Unavailable`** (lock timeout) |
| **Indisponibilidade do Banco / Pool Agroal Esgotado** | `JDBCConnectionException` / `SQLTransientConnectionException` / `SQLException` | Classe `08*` (`08001`, `08003`, `08006`), `53300` (too many connections), `57P01`–`57P03` (shutdown/starting) | PostgreSQL reiniciando, rede caída ou pool Agroal saturado sob carga | HTTP 500; risco de expor host/porta/nome do banco em mensagens JDBC; cascata de falhas no login/home. | **`503 Service Unavailable`** com `Retry-After: 5` e mensagem segura |
| **Erro de Schema / SQL / LazyInit (Bug Interno)** | `SQLGrammarException`, `LazyInitializationException`, `NonUniqueResultException` | Classe `42*` (`42P01`, `42703`, `42601`) | Erro de mapeamento JPA, query HQL/SQL quebrada, acesso lazy fora da transação | HTTP 500 com risco alto de **vazamento de SQL e estrutura interna de tabelas**. | **`500 Internal Server Error`** com mensagem genérica + `errorId` (UUID) para correlação nos logs |
| **Indisponibilidade do Redis (Carrinho)** | `io.vertx.redis.client.impl.ErrorType` / `RuntimeException` via `RedisCarrinhoStore` | N/A (Redis) | Qualquer operação em `/me/carrinho/**` ou `/me/checkout/**` com Redis fora do ar | Hoje lança `WebApplicationException(503)` que sai com **body vazio**; frontend mostra erro técnico em inglês. | **`503 Service Unavailable`** em RFC 7807 com `detail` amigável |

### 3.1. Resumo dos 4 Grandes Impactos

1. **Segurança (OWASP A05 — Security Misconfiguration & Information Exposure):**
   Exceções não mapeadas podem expor nomes de tabelas, colunas, constraints, queries SQL, versão do PostgreSQL e trechos de stack trace (principalmente se perfis ou proxies não sanitizarem respostas 500). Para `UNIQUE` em CPF/email, mensagens devem ser cuidadosamente formuladas conforme o contexto (área autenticada/admin vs cadastro público).
2. **Integridade de Dados (Consistência Transacional vs Sistemas Externos):**
   O banco faz rollback em erros SQL, mas chamadas síncronas a **Keycloak** e **SeaweedFS (S3)** feitas *antes* do commit não participam da transação JTA. Sem flush prévio ou sincronização pós-commit, um erro de FK ou UNIQUE gera estado corrompido entre sistemas.
3. **Experiência do Usuário (UX):**
   O usuário recebe mensagens técnicas em inglês (`Http failure response... 500`) ou HTML cru no `MatSnackBar`, sem saber se errou um campo (CPF/cupom duplicado), se o registro tem vínculos impedindo exclusão, ou se é uma indisponibilidade temporária.
4. **Observabilidade e Suporte:**
   Sem um `errorId` único retornado no JSON e registrado no log do servidor, correlacionar um print de erro enviado por um cliente/admin com a stack trace real no log do Quarkus é lento e impreciso.

---

## 4. Recursos do Framework Quarkus para Exceções de Banco

O projeto utiliza **Quarkus 3.32.1** com **`quarkus-rest`** (sucessor do RESTEasy Reactive), **ArC (CDI)**, **Narayana JTA** e **Hibernate ORM with Panache**. Essa combinação oferece recursos muito superiores aos `ExceptionMapper` clássicos do Jakarta REST.

### 4.1. `@ServerExceptionMapper` vs `ExceptionMapper<T>` Clássico

| Aspecto | `ExceptionMapper<T>` (Atual no Projeto) | `@ServerExceptionMapper` (Quarkus REST — Recomendado) |
| :--- | :--- | :--- |
| **Organização** | 1 classe `@Provider` por exceção | Múltiplos métodos na mesma classe (ou agrupados por domínio: validação, banco, HTTP, fallback) |
| **Injeção de contexto** | Requer campos `@Context UriInfo` mutáveis | Parâmetros diretos no método (`UriInfo`, `HttpHeaders`, `RoutingContext`, `HttpServerRequest`) |
| **Tipo de retorno** | Apenas `jakarta.ws.rs.core.Response` | `RestResponse<ProblemDetails>` (fortemente tipado, mais ergonômico e integrável com OpenAPI) |
| **Prioridade** | `@Priority` na classe inteira | `@ServerExceptionMapper(priority = Priorities.USER)` por método |
| **Desempenho / Build-time** | Registrado via discovery JAX-RS padrão | Otimizado em tempo de build pelo Quarkus REST (sem reflexão em runtime; ideal para Native Image) |

### 4.2. Entendendo a Cadeia de Encapsulamento (Unwrapping) no Quarkus

Este é o ponto mais importante ao tratar exceções de banco no Quarkus. Uma mesma violação `UNIQUE` no PostgreSQL pode chegar ao Quarkus REST embrulhada de **três formas diferentes**, dependendo de onde ocorreu o `flush()`:

1. **Flush explícito dentro do Service (`repository.flush()`):**
   `org.hibernate.exception.ConstraintViolationException` ➔ `PSQLException (SQLState: 23505)`
2. **Commit automático no fim do método `@Transactional` do Service/Resource:**
   `io.quarkus.arc.ArcUndeclaredThrowableException` ➔ `jakarta.transaction.RollbackException` ➔ `jakarta.persistence.PersistenceException` ➔ `org.hibernate.exception.ConstraintViolationException` ➔ `PSQLException (SQLState: 23505)`
3. **Subtransação programática via `QuarkusTransaction.requiringNew()`:**
   `io.quarkus.narayana.jta.QuarkusTransactionException` ➔ `jakarta.transaction.RollbackException` ➔ `jakarta.persistence.PersistenceException` ➔ `JDBCException` ➔ `SQLException`

> **Lição arquitetural:** Um `@ServerExceptionMapper` registrado apenas para `PersistenceException` **falhará** em capturar erros que ocorrem no commit do `@Transactional`, pois a exceção de topo lançada pelo interceptor JTA/ArC é `ArcUndeclaredThrowableException` ou `RollbackException` (ou `QuarkusTransactionException`). Por isso, é indispensável criar um **extrator de causa raiz (`DatabaseExceptionClassifier`)** acionado pelos mappers de `PersistenceException`, `RollbackException`, `ArcUndeclaredThrowableException`, `QuarkusTransactionException` e `SQLException`.

### 4.3. Portabilidade entre PostgreSQL (Dev/Prod) e H2 (Testes)

No projeto, [`application.properties`](backend/src/main/resources/application.properties#L2) usa **PostgreSQL**, enquanto [`src/test/resources/application.properties`](backend/src/test/resources/application.properties#L1) usa **H2 em memória**.

- **Evite** importar `org.postgresql.util.PSQLException` diretamente nos mappers (acoplamento ao driver e quebra nos testes com H2).
- **Prefira** duas APIs portáveis já presentes no classpath do Hibernate/JDBC:
  1. **`org.hibernate.JDBCException`** (e subclasses `ConstraintViolationException`, `DataException`, `JDBCConnectionException`, `LockAcquisitionException`, `SQLGrammarException`): fornece `getSQLState()`, `getErrorCode()` e, em `ConstraintViolationException`, `getConstraintName()`.
  2. **`java.sql.SQLException.getSQLState()`**: tanto o **PostgreSQL** quanto o **H2** seguem o padrão ANSI/SQL para os códigos críticos (`23505` unique, `23503` FK, `23502` not null, `22001` truncamento, `08*` conexão)!

### 4.4. Propriedades do Quarkus para Segurança e Resiliência de Banco

Em `application.properties`, o Quarkus permite configurar comportamento distinto por perfil (`%dev` vs `%prod`) e timeouts no pool Agroal:

```properties
# Pool Agroal — evita requisições presas indefinidamente quando o PostgreSQL cai ou satura
quarkus.datasource.jdbc.acquisition-timeout=5S
quarkus.datasource.jdbc.max-size=20
quarkus.datasource.jdbc.min-size=5
quarkus.datasource.jdbc.validation-query-sql=SELECT 1
quarkus.datasource.jdbc.leak-detection-interval=30S

# Hibernate ORM — timeout de query e desativação de geração automática em produção
quarkus.hibernate-orm.unsupported-properties."jakarta.persistence.query.timeout"=15000
%prod.quarkus.hibernate-orm.database.generation=none
%prod.quarkus.hibernate-orm.log.sql=false
%prod.quarkus.hibernate-orm.log.bind-parameters=false

# Segurança em respostas de erro do Quarkus REST em produção
%prod.quarkus.http.record-request-start-time=false
```

---

## 5. Arquitetura Alvo e Guia Prático de Refatoração

### 5.1. Nova Estrutura do Pacote `exception`

```text
br.unitins.tp1.xadrez.e.comerce.exception/
├── ProblemDetails.java                 # Record imutável (RFC 7807/9457 + errorId + code)
├── FieldError.java                     # Record imutável (corrige equals/hashCode)
├── ProblemType.java                    # Enum central de tipos, títulos, códigos e URIs
├── BusinessException.java              # Opcional: base para exceções de domínio
├── ResourceConflictException.java      # Opcional: 409 de domínio sem acoplar a JAX-RS
├── db/
│   ├── DatabaseErrorCategory.java      # Enum (UNIQUE, FK, NOT_NULL, DATA, LOCK, UNAVAILABLE, TIMEOUT, INTERNAL)
│   ├── DatabaseErrorInfo.java          # Record resultado da classificação
│   ├── DatabaseExceptionClassifier.java# @ApplicationScoped — unwrap + análise de Hibernate/SQLState
│   └── ConstraintMessageRegistry.java  # @ApplicationScoped — mapeia uk_*/fk_* para msg amigável + field
└── mapper/
    └── GlobalExceptionMappers.java     # @ServerExceptionMapper centralizado (Quarkus REST)
```

> **Migração limpa:** Os 3 mappers antigos (`BadRequestExceptionMapper`, `ConstraintViolationExceptionMapper`, `NotFoundExceptionMapper`) são substituídos por `GlobalExceptionMappers` (mantendo 100% de compatibilidade com os testes existentes de 400, 404 e 422!).

### 5.2. Modelo `ProblemDetails` e `FieldError` (Java 25 Records)

Evolução mantendo retrocompatibilidade total com o contrato atual (`type`, `title`, `status`, `detail`, `instance`, `timestamp`, `errors`) e adicionando `code` e `errorId`:

```java
package br.unitins.tp1.xadrez.e.comerce.exception;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.OffsetDateTime;
import java.util.List;

public record FieldError(String field, String message) {}
```

```java
package br.unitins.tp1.xadrez.e.comerce.exception;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.OffsetDateTime;
import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ProblemDetails(
        String type,
        String title,
        int status,
        String detail,
        String instance,
        OffsetDateTime timestamp,
        String code,
        String errorId,
        List<FieldError> errors
) {
    public static final String MEDIA_TYPE = "application/problem+json";

    public static ProblemDetails of(
            ProblemType problemType,
            int status,
            String detail,
            String instance,
            String errorId,
            List<FieldError> errors) {
        return new ProblemDetails(
                problemType.getUri(),
                problemType.getTitle(),
                status,
                detail,
                normalizeInstance(instance),
                OffsetDateTime.now(),
                problemType.getCode(),
                errorId,
                (errors == null || errors.isEmpty()) ? null : errors);
    }

    private static String normalizeInstance(String path) {
        if (path == null || path.isBlank()) {
            return "/";
        }
        return path.startsWith("/") ? path : "/" + path;
    }
}
```

### 5.3. Enum `ProblemType`

Substitui URLs hardcoded (`https://example.com/problems/...`) por um catálogo semântico consistente:

```java
package br.unitins.tp1.xadrez.e.comerce.exception;

public enum ProblemType {
    VALIDATION_ERROR("validation-error", "Validation Error", "VALIDATION_ERROR"),
    BAD_REQUEST("bad-request", "Bad Request", "BAD_REQUEST"),
    NOT_FOUND("not-found", "Not Found", "RESOURCE_NOT_FOUND"),
    CONFLICT("conflict", "Conflict", "RESOURCE_CONFLICT"),
    DB_UNIQUE_VIOLATION("unique-violation", "Conflito de Registro Único", "DB_UNIQUE_VIOLATION"),
    DB_FOREIGN_KEY_VIOLATION("foreign-key-violation", "Violação de Integridade Referencial", "DB_FOREIGN_KEY_VIOLATION"),
    DB_DATA_INTEGRITY("data-integrity", "Dados Inválidos para Persistência", "DB_DATA_INTEGRITY"),
    DB_OPTIMISTIC_LOCK("optimistic-lock", "Conflito de Concorrência", "DB_CONCURRENCY_CONFLICT"),
    DB_UNAVAILABLE("database-unavailable", "Serviço Temporariamente Indisponível", "DB_UNAVAILABLE"),
    DB_TIMEOUT("database-timeout", "Tempo Limite Excedido", "DB_TIMEOUT"),
    SERVICE_UNAVAILABLE("service-unavailable", "Serviço Indisponível", "SERVICE_UNAVAILABLE"),
    INTERNAL_ERROR("internal-error", "Erro Interno do Servidor", "INTERNAL_SERVER_ERROR");

    private static final String BASE_URI = "https://gambito-store.unitins.br/problems/";

    private final String slug;
    private final String title;
    private final String code;

    ProblemType(String slug, String title, String code) {
        this.slug = slug;
        this.title = title;
        this.code = code;
    }

    public String getUri() { return BASE_URI + slug; }
    public String getTitle() { return title; }
    public String getCode() { return code; }
}
```

### 5.4. Classificador de Exceções de Banco (`DatabaseExceptionClassifier`)

Percorre a cadeia completa de causas (protegido contra loops), reconhece exceções JPA, Hibernate e `SQLException` por **SQLState ANSI**, funcionando igualmente no **PostgreSQL** e no **H2**:

```java
package br.unitins.tp1.xadrez.e.comerce.exception.db;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityNotFoundException;
import jakarta.persistence.LockTimeoutException;
import jakarta.persistence.OptimisticLockException;
import jakarta.persistence.PessimisticLockException;
import jakarta.persistence.QueryTimeoutException;
import java.sql.SQLException;
import java.sql.SQLTransientConnectionException;
import java.util.Collections;
import java.util.IdentityHashMap;
import java.util.Optional;
import java.util.Set;
import org.hibernate.JDBCException;
import org.hibernate.PropertyValueException;
import org.hibernate.StaleObjectStateException;
import org.hibernate.exception.ConstraintViolationException;
import org.hibernate.exception.DataException;
import org.hibernate.exception.JDBCConnectionException;
import org.hibernate.exception.LockAcquisitionException;

@ApplicationScoped
public class DatabaseExceptionClassifier {

    public Optional<DatabaseErrorInfo> classify(Throwable throwable) {
        Set<Throwable> visited = Collections.newSetFromMap(new IdentityHashMap<>());
        Throwable current = throwable;

        String constraintName = null;
        String sqlState = null;

        // 1. Inspeciona exceções mais específicas (Hibernate / JPA) na cadeia inteira
        while (current != null && visited.add(current)) {
            if (current instanceof OptimisticLockException || current instanceof StaleObjectStateException) {
                return Optional.of(new DatabaseErrorInfo(DatabaseErrorCategory.OPTIMISTIC_LOCK, null, null, null));
            }
            if (current instanceof EntityNotFoundException) {
                return Optional.of(new DatabaseErrorInfo(DatabaseErrorCategory.ENTITY_NOT_FOUND, null, null, null));
            }
            if (current instanceof QueryTimeoutException) {
                return Optional.of(new DatabaseErrorInfo(DatabaseErrorCategory.TIMEOUT, null, null, null));
            }
            if (current instanceof LockTimeoutException || current instanceof PessimisticLockException
                    || current instanceof LockAcquisitionException) {
                return Optional.of(new DatabaseErrorInfo(DatabaseErrorCategory.LOCK_CONFLICT, null, null, null));
            }
            if (current instanceof JDBCConnectionException || current instanceof SQLTransientConnectionException) {
                return Optional.of(new DatabaseErrorInfo(DatabaseErrorCategory.UNAVAILABLE, null, null, null));
            }
            if (current instanceof PropertyValueException pve) {
                return Optional.of(new DatabaseErrorInfo(
                        DatabaseErrorCategory.NOT_NULL_VIOLATION, null, null, pve.getPropertyName()));
            }
            if (current instanceof ConstraintViolationException cve) {
                constraintName = normalizeConstraintName(cve.getConstraintName());
                sqlState = cve.getSQLState();
                return Optional.of(classifyConstraint(sqlState, constraintName));
            }
            if (current instanceof DataException de) {
                return Optional.of(new DatabaseErrorInfo(
                        DatabaseErrorCategory.DATA_EXCEPTION, de.getSQLState(), null, null));
            }
            if (current instanceof JDBCException je && sqlState == null) {
                sqlState = je.getSQLState();
            }
            if (current instanceof SQLException sqlEx) {
                DatabaseErrorInfo byState = classifyBySqlState(sqlEx.getSQLState(), constraintName);
                if (byState != null) {
                    return Optional.of(byState);
                }
            }
            current = current.getCause();
        }

        if (sqlState != null) {
            return Optional.ofNullable(classifyBySqlState(sqlState, constraintName));
        }

        return Optional.empty();
    }

    private DatabaseErrorInfo classifyConstraint(String sqlState, String constraintName) {
        if ("23505".equals(sqlState)) {
            return new DatabaseErrorInfo(DatabaseErrorCategory.UNIQUE_VIOLATION, sqlState, constraintName, null);
        }
        if ("23503".equals(sqlState)) {
            return new DatabaseErrorInfo(DatabaseErrorCategory.FOREIGN_KEY_VIOLATION, sqlState, constraintName, null);
        }
        if ("23502".equals(sqlState)) {
            return new DatabaseErrorInfo(DatabaseErrorCategory.NOT_NULL_VIOLATION, sqlState, constraintName, null);
        }
        if ("23514".equals(sqlState)) {
            return new DatabaseErrorInfo(DatabaseErrorCategory.CHECK_VIOLATION, sqlState, constraintName, null);
        }
        return new DatabaseErrorInfo(DatabaseErrorCategory.DATA_INTEGRITY_GENERIC, sqlState, constraintName, null);
    }

    private DatabaseErrorInfo classifyBySqlState(String sqlState, String constraintName) {
        if (sqlState == null || sqlState.length() < 2) {
            return null;
        }
        return switch (sqlState) {
            case "23505" -> new DatabaseErrorInfo(DatabaseErrorCategory.UNIQUE_VIOLATION, sqlState, constraintName, null);
            case "23503" -> new DatabaseErrorInfo(DatabaseErrorCategory.FOREIGN_KEY_VIOLATION, sqlState, constraintName, null);
            case "23502" -> new DatabaseErrorInfo(DatabaseErrorCategory.NOT_NULL_VIOLATION, sqlState, constraintName, null);
            case "23514" -> new DatabaseErrorInfo(DatabaseErrorCategory.CHECK_VIOLATION, sqlState, constraintName, null);
            case "22001", "22003", "22P02" -> new DatabaseErrorInfo(DatabaseErrorCategory.DATA_EXCEPTION, sqlState, null, null);
            case "40P01", "40001", "55P03" -> new DatabaseErrorInfo(DatabaseErrorCategory.LOCK_CONFLICT, sqlState, null, null);
            case "57014" -> new DatabaseErrorInfo(DatabaseErrorCategory.TIMEOUT, sqlState, null, null);
            case "53300", "57P01", "57P02", "57P03" -> new DatabaseErrorInfo(DatabaseErrorCategory.UNAVAILABLE, sqlState, null, null);
            default -> {
                if (sqlState.startsWith("08")) {
                    yield new DatabaseErrorInfo(DatabaseErrorCategory.UNAVAILABLE, sqlState, null, null);
                }
                if (sqlState.startsWith("23")) {
                    yield new DatabaseErrorInfo(DatabaseErrorCategory.DATA_INTEGRITY_GENERIC, sqlState, constraintName, null);
                }
                if (sqlState.startsWith("22")) {
                    yield new DatabaseErrorInfo(DatabaseErrorCategory.DATA_EXCEPTION, sqlState, null, null);
                }
                yield null;
            }
        };
    }

    private String normalizeConstraintName(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        // Remove schema prefix ou aspas (ex.: "public.uk_usuario_cpf" -> "uk_usuario_cpf")
        String clean = raw.replace("\"", "").trim().toLowerCase();
        int dot = clean.lastIndexOf('.');
        return dot >= 0 ? clean.substring(dot + 1) : clean;
    }
}
```

### 5.5. Catálogo de Mensagens por Constraint (`ConstraintMessageRegistry`)

Traduz constraints explícitas para mensagens seguras e acionáveis (incluindo o campo do formulário para destaque visual):

```java
package br.unitins.tp1.xadrez.e.comerce.exception.db;

import jakarta.enterprise.context.ApplicationScoped;
import java.util.Map;
import java.util.Optional;

@ApplicationScoped
public class ConstraintMessageRegistry {

    public record ConstraintFeedback(String field, String message) {}

    private static final Map<String, ConstraintFeedback> MESSAGES = Map.ofEntries(
            // Constraints UNIQUE
            Map.entry("uk_usuario_email", new ConstraintFeedback("email", "Já existe um usuário cadastrado com este e-mail.")),
            Map.entry("uk_usuario_cpf", new ConstraintFeedback("cpf", "Este CPF já está vinculado a outra conta.")),
            Map.entry("uk_usuario_keycloak_id", new ConstraintFeedback(null, "Esta conta já está vinculada no sistema.")),
            Map.entry("uk_cliente_cpf", new ConstraintFeedback("cpf", "Já existe um cliente cadastrado com este CPF.")),
            Map.entry("uk_cupom_codigo", new ConstraintFeedback("codigo", "Já existe um cupom cadastrado com este código.")),
            Map.entry("uk_tema_nome", new ConstraintFeedback("nome", "Já existe um tema cadastrado com este nome.")),
            Map.entry("uk_tema_slug", new ConstraintFeedback("slug", "Já existe um tema cadastrado com este slug.")),
            Map.entry("uk_pagamento_pedido", new ConstraintFeedback(null, "Já existe um pagamento registrado para este pedido.")),
            Map.entry("uk_lista_desejos_usuario", new ConstraintFeedback(null, "A lista de desejos deste usuário já foi criada.")),

            // Constraints FOREIGN KEY
            Map.entry("fk_pedido_usuario", new ConstraintFeedback(null, "Não é possível excluir o usuário pois existem pedidos vinculados a ele.")),
            Map.entry("fk_endereco_usuario", new ConstraintFeedback(null, "Não é possível excluir o usuário pois existem endereços vinculados a ele.")),
            Map.entry("fk_pedido_item_pedido", new ConstraintFeedback(null, "Não é possível excluir o pedido pois ele possui itens associados.")),
            Map.entry("fk_pagamento_pedido", new ConstraintFeedback(null, "Não é possível excluir o pedido pois ele possui pagamento registrado."))
    );

    public Optional<ConstraintFeedback> resolve(String constraintName) {
        if (constraintName == null || constraintName.isBlank()) {
            return Optional.empty();
        }
        String normalized = constraintName.toLowerCase();
        // Match exato (PostgreSQL) ou por prefixo/contém (H2 costuma anexar _INDEX_X)
        if (MESSAGES.containsKey(normalized)) {
            return Optional.of(MESSAGES.get(normalized));
        }
        return MESSAGES.entrySet().stream()
                .filter(entry -> normalized.contains(entry.getKey()))
                .map(Map.Entry::getValue)
                .findFirst();
    }
}
```

### 5.6. Mapeador Global com `@ServerExceptionMapper` do Quarkus REST

A classe abaixo centraliza o mapeamento de exceções de validação, negócio, HTTP, banco de dados, transações JTA e fallback 500 usando **`@ServerExceptionMapper`** e **`RestResponse<ProblemDetails>`**:

```java
package br.unitins.tp1.xadrez.e.comerce.exception.mapper;

import br.unitins.tp1.xadrez.e.comerce.exception.FieldError;
import br.unitins.tp1.xadrez.e.comerce.exception.ProblemDetails;
import br.unitins.tp1.xadrez.e.comerce.exception.ProblemType;
import br.unitins.tp1.xadrez.e.comerce.exception.db.ConstraintMessageRegistry;
import br.unitins.tp1.xadrez.e.comerce.exception.db.DatabaseErrorInfo;
import br.unitins.tp1.xadrez.e.comerce.exception.db.DatabaseExceptionClassifier;
import io.quarkus.arc.ArcUndeclaredThrowableException;
import io.quarkus.narayana.jta.QuarkusTransactionException;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.persistence.PersistenceException;
import jakarta.transaction.RollbackException;
import jakarta.validation.ConstraintViolationException;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.HttpHeaders;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.jboss.logging.Logger;
import org.jboss.resteasy.reactive.RestResponse;
import org.jboss.resteasy.reactive.server.ServerExceptionMapper;

@ApplicationScoped
public class GlobalExceptionMappers {

    private static final Logger LOG = Logger.getLogger(GlobalExceptionMappers.class);

    @Inject
    DatabaseExceptionClassifier dbClassifier;

    @Inject
    ConstraintMessageRegistry constraintMessages;

    // 1. Bean Validation (HTTP 422)
    @ServerExceptionMapper
    public RestResponse<ProblemDetails> mapValidation(ConstraintViolationException ex, UriInfo uriInfo) {
        List<FieldError> fieldErrors = ex.getConstraintViolations().stream()
                .map(v -> new FieldError(fieldFromPath(v.getPropertyPath().toString()), v.getMessage()))
                .distinct()
                .toList();

        return buildResponse(
                Response.Status.fromStatusCode(422),
                ProblemType.VALIDATION_ERROR,
                "Um ou mais campos não passaram na validação.",
                uriInfo,
                null,
                fieldErrors,
                null);
    }

    // 2. NotFoundException (HTTP 404)
    @ServerExceptionMapper
    public RestResponse<ProblemDetails> mapNotFound(NotFoundException ex, UriInfo uriInfo) {
        return buildResponse(
                Response.Status.NOT_FOUND,
                ProblemType.NOT_FOUND,
                ex.getMessage() != null ? ex.getMessage() : "Recurso não encontrado.",
                uriInfo,
                null,
                null,
                null);
    }

    // 3. BadRequestException (HTTP 400)
    @ServerExceptionMapper
    public RestResponse<ProblemDetails> mapBadRequest(BadRequestException ex, UriInfo uriInfo) {
        return buildResponse(
                Response.Status.BAD_REQUEST,
                ProblemType.BAD_REQUEST,
                ex.getMessage() != null ? ex.getMessage() : "Requisição inválida.",
                uriInfo,
                null,
                null,
                null);
    }

    // 4. WebApplicationException (corrige 409, 412, 503, 401 com body vazio!)
    @ServerExceptionMapper
    public RestResponse<ProblemDetails> mapWebApplication(WebApplicationException ex, UriInfo uriInfo) {
        int statusCode = ex.getResponse() != null ? ex.getResponse().getStatus() : 500;
        Response.Status status = Response.Status.fromStatusCode(statusCode);
        String errorId = statusCode >= 500 ? UUID.randomUUID().toString() : null;

        if (statusCode >= 500) {
            LOG.errorf(ex, "[errorId=%s] Erro HTTP %d em %s", errorId, statusCode, uriInfo.getPath());
        }

        ProblemType type = switch (statusCode) {
            case 400 -> ProblemType.BAD_REQUEST;
            case 404 -> ProblemType.NOT_FOUND;
            case 409 -> ProblemType.CONFLICT;
            case 503 -> ProblemType.SERVICE_UNAVAILABLE;
            default -> statusCode >= 500 ? ProblemType.INTERNAL_ERROR : ProblemType.BAD_REQUEST;
        };

        String detail = (statusCode >= 500 && statusCode != 503)
                ? "Ocorreu um erro interno ao processar a solicitação."
                : (ex.getMessage() != null ? ex.getMessage() : type.getTitle());

        return buildResponse(status, type, detail, uriInfo, errorId, null, statusCode == 503 ? "5" : null);
    }

    // 5. Exceções de Persistência, JDBC e Commit de Transação (JTA / ArC / QuarkusTransaction)
    @ServerExceptionMapper
    public RestResponse<ProblemDetails> mapPersistence(PersistenceException ex, UriInfo uriInfo) {
        return handleDatabaseOrUnexpected(ex, uriInfo);
    }

    @ServerExceptionMapper
    public RestResponse<ProblemDetails> mapRollback(RollbackException ex, UriInfo uriInfo) {
        return handleDatabaseOrUnexpected(ex, uriInfo);
    }

    @ServerExceptionMapper
    public RestResponse<ProblemDetails> mapArcTransactionWrapper(ArcUndeclaredThrowableException ex, UriInfo uriInfo) {
        return handleDatabaseOrUnexpected(ex, uriInfo);
    }

    @ServerExceptionMapper
    public RestResponse<ProblemDetails> mapQuarkusTransaction(QuarkusTransactionException ex, UriInfo uriInfo) {
        return handleDatabaseOrUnexpected(ex, uriInfo);
    }

    @ServerExceptionMapper
    public RestResponse<ProblemDetails> mapSqlException(SQLException ex, UriInfo uriInfo) {
        return handleDatabaseOrUnexpected(ex, uriInfo);
    }

    // 6. Fallback global (nunca vazar stack trace ou SQL ao cliente!)
    @ServerExceptionMapper
    public RestResponse<ProblemDetails> mapFallback(Throwable ex, UriInfo uriInfo) {
        return handleDatabaseOrUnexpected(ex, uriInfo);
    }

    private RestResponse<ProblemDetails> handleDatabaseOrUnexpected(Throwable ex, UriInfo uriInfo) {
        Optional<DatabaseErrorInfo> classified = dbClassifier.classify(ex);
        if (classified.isEmpty()) {
            return buildInternalError(ex, uriInfo);
        }

        DatabaseErrorInfo info = classified.get();
        String errorId = UUID.randomUUID().toString();

        return switch (info.category()) {
            case UNIQUE_VIOLATION -> {
                LOG.warnf("[errorId=%s] Violação UNIQUE (constraint=%s, sqlState=%s) em %s",
                        errorId, info.constraintName(), info.sqlState(), uriInfo.getPath());
                var feedback = constraintMessages.resolve(info.constraintName());
                String detail = feedback.map(ConstraintMessageRegistry.ConstraintFeedback::message)
                        .orElse("Já existe um registro cadastrado com os dados informados.");
                List<FieldError> fieldErrors = feedback
                        .filter(f -> f.field() != null)
                        .map(f -> List.of(new FieldError(f.field(), f.message())))
                        .orElse(null);
                yield buildResponse(Response.Status.CONFLICT, ProblemType.DB_UNIQUE_VIOLATION,
                        detail, uriInfo, errorId, fieldErrors, null);
            }
            case FOREIGN_KEY_VIOLATION -> {
                LOG.warnf("[errorId=%s] Violação FK (constraint=%s, sqlState=%s) em %s",
                        errorId, info.constraintName(), info.sqlState(), uriInfo.getPath());
                String detail = constraintMessages.resolve(info.constraintName())
                        .map(ConstraintMessageRegistry.ConstraintFeedback::message)
                        .orElse("Não foi possível concluir a operação pois existem registros vinculados.");
                yield buildResponse(Response.Status.CONFLICT, ProblemType.DB_FOREIGN_KEY_VIOLATION,
                        detail, uriInfo, errorId, null, null);
            }
            case NOT_NULL_VIOLATION, CHECK_VIOLATION, DATA_EXCEPTION, DATA_INTEGRITY_GENERIC -> {
                LOG.warnf(ex, "[errorId=%s] Violação de integridade/dados (cat=%s, sqlState=%s) em %s",
                        errorId, info.category(), info.sqlState(), uriInfo.getPath());
                List<FieldError> fieldErrors = info.propertyName() != null
                        ? List.of(new FieldError(info.propertyName(), "Campo obrigatório."))
                        : null;
                yield buildResponse(Response.Status.fromStatusCode(422), ProblemType.DB_DATA_INTEGRITY,
                        "Os dados enviados violam restrições de integridade ou tamanho máximo permitido.",
                        uriInfo, errorId, fieldErrors, null);
            }
            case OPTIMISTIC_LOCK, LOCK_CONFLICT -> {
                LOG.warnf(ex, "[errorId=%s] Conflito de concorrência/lock (%s) em %s",
                        errorId, info.category(), uriInfo.getPath());
                yield buildResponse(Response.Status.CONFLICT, ProblemType.DB_OPTIMISTIC_LOCK,
                        "Este recurso foi modificado simultaneamente por outra operação. Atualize os dados e tente novamente.",
                        uriInfo, errorId, null, null);
            }
            case ENTITY_NOT_FOUND -> buildResponse(Response.Status.NOT_FOUND, ProblemType.NOT_FOUND,
                    "Recurso não encontrado.", uriInfo, null, null, null);
            case UNAVAILABLE -> {
                LOG.errorf(ex, "[errorId=%s] Banco de dados indisponível (sqlState=%s) em %s",
                        errorId, info.sqlState(), uriInfo.getPath());
                yield buildResponse(Response.Status.SERVICE_UNAVAILABLE, ProblemType.DB_UNAVAILABLE,
                        "O serviço de dados está temporariamente indisponível. Tente novamente em instantes.",
                        uriInfo, errorId, null, "5");
            }
            case TIMEOUT -> {
                LOG.errorf(ex, "[errorId=%s] Timeout de banco de dados (sqlState=%s) em %s",
                        errorId, info.sqlState(), uriInfo.getPath());
                yield buildResponse(Response.Status.GATEWAY_TIMEOUT, ProblemType.DB_TIMEOUT,
                        "A operação excedeu o tempo limite de resposta. Tente novamente.",
                        uriInfo, errorId, null, "5");
            }
        };
    }

    private RestResponse<ProblemDetails> buildInternalError(Throwable ex, UriInfo uriInfo) {
        String errorId = UUID.randomUUID().toString();
        LOG.errorf(ex, "[errorId=%s] Erro interno não tratado em %s", errorId, uriInfo.getPath());
        return buildResponse(
                Response.Status.INTERNAL_SERVER_ERROR,
                ProblemType.INTERNAL_ERROR,
                "Ocorreu um erro interno inesperado. Informe o código de rastreio ao suporte se o problema persistir.",
                uriInfo,
                errorId,
                null,
                null);
    }

    private RestResponse<ProblemDetails> buildResponse(
            Response.Status status,
            ProblemType problemType,
            String detail,
            UriInfo uriInfo,
            String errorId,
            List<FieldError> errors,
            String retryAfterSeconds) {

        int statusCode = status != null ? status.getStatusCode() : 500;
        String path = uriInfo != null ? uriInfo.getRequestUri().getPath() : "/";

        ProblemDetails problem = ProblemDetails.of(problemType, statusCode, detail, path, errorId, errors);

        RestResponse.ResponseBuilder<ProblemDetails> builder = RestResponse.ResponseBuilder
                .create(statusCode, problem)
                .header(HttpHeaders.CONTENT_TYPE, ProblemDetails.MEDIA_TYPE);

        if (retryAfterSeconds != null) {
            builder.header(HttpHeaders.RETRY_AFTER, retryAfterSeconds);
        }

        return builder.build();
    }

    private String fieldFromPath(String propertyPath) {
        int index = propertyPath.lastIndexOf('.');
        return index >= 0 ? propertyPath.substring(index + 1) : propertyPath;
    }
}
```

> **Nota importante sobre segurança no Quarkus OIDC / Security:** Não intercepte `io.quarkus.security.UnauthorizedException` ou `io.quarkus.security.ForbiddenException` no `mapFallback`! No Quarkus REST, exceções mais específicas registradas pelo `quarkus-security` (como `AuthenticationFailedException`, `ForbiddenException`, `UnauthorizedException`) têm precedência automática sobre um mapper genérico de `Throwable`, preservando o fluxo BFF OIDC (`401`/`403`/`499`). Valide isso explicitamente na suíte de testes de integração (`AuthResourceTest` e `@TestSecurity`).

---

## 6. Ajustes Complementares no Domínio, Transações e Frontend

O tratamento global de exceções só atinge maturidade plena quando combinado com os ajustes abaixo nas camadas de modelo, serviço e frontend.

### 6.1. Nomeação Explícita de Constraints nas Entidades JPA

Adicione nomes determinísticos para que o `ConstraintMessageRegistry` funcione de forma estável no PostgreSQL e no H2:

```java
// Usuario.java
@Entity
@Table(name = "usuario", uniqueConstraints = {
    @UniqueConstraint(name = "uk_usuario_email", columnNames = "email"),
    @UniqueConstraint(name = "uk_usuario_keycloak_id", columnNames = "keycloak_id"),
    @UniqueConstraint(name = "uk_usuario_cpf", columnNames = "cpf")
})
public class Usuario extends DefaultEntity { ... }

// CupomDesconto.java
@Entity
@Table(name = "cupom_desconto", uniqueConstraints = {
    @UniqueConstraint(name = "uk_cupom_codigo", columnNames = "codigo")
})
public class CupomDesconto extends DefaultEntity { ... }

// Tema.java
@Entity
@Table(name = "tema", uniqueConstraints = {
    @UniqueConstraint(name = "uk_tema_nome", columnNames = "nome"),
    @UniqueConstraint(name = "uk_tema_slug", columnNames = "slug")
})
public class Tema extends DefaultEntity { ... }

// Cliente.java
@Entity
@Table(name = "cliente", uniqueConstraints = {
    @UniqueConstraint(name = "uk_cliente_cpf", columnNames = "cpf")
})
public class Cliente extends DefaultEntity { ... }

// Pedido.java (exemplo de FK nomeada)
@ManyToOne
@JoinColumn(name = "usuario_id", foreignKey = @ForeignKey(name = "fk_pedido_usuario"))
private Usuario usuario;
```

### 6.2. Consistência Transacional vs Sistemas Externos (Keycloak e SeaweedFS)

Para eliminar *split-brain* em [`UsuarioServiceImpl`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/UsuarioServiceImpl.java):

1. **Em `delete(String identificador)`:**
   - Execute `repository.delete(usuario); repository.flush();` **ANTES** de chamar `keycloakAdminService.deletarUsuario(...)` — ou melhor ainda, dispare um evento CDI observado apenas após o commit bem-sucedido (`@Observes(during = TransactionPhase.AFTER_SUCCESS)`).
   - Se houver FK em `pedido` ou `endereco`, o `flush()` dispara `ConstraintViolationException (23503)` imediatamente, a transação sofre rollback, o mapper retorna **`409 Conflict`** com mensagem amigável e **o usuário permanece íntegro no Keycloak**.
2. **Em `atualizarPerfil(UsuarioPerfilUpdateDTO dto)`:**
   - Execute a validação/atualização local e `repository.flush()` **antes** de sincronizar o nome no Keycloak (ou via `TransactionPhase.AFTER_SUCCESS`).
   - Se o CPF violar `uk_usuario_cpf`, o banco falha antes de tocar no Keycloak e o mapper retorna **`409 Conflict`** destacando o campo `cpf`.
3. **Em `obterOuCriarUsuarioLocal()`:**
   - Substitua `isConstraintViolation(ex)` pelo `dbClassifier.classify(ex)` verificando especificamente `category == DatabaseErrorCategory.UNIQUE_VIOLATION` — evitando engolir quedas de conexão ou outros erros JPA.

### 6.3. Padronização de `@Transactional`, Validações de DTO e Controle de Concorrência

- **Mover `@Transactional` exclusivamente para a camada `Service`:**
  - Adicionar `@Transactional` em [`CupomDescontoServiceImpl.create`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/CupomDescontoServiceImpl.java#L38) e `update`.
  - Remover `@Transactional` dos Resources (`CupomDescontoResource`, `TemaResource`, `MaterialAdminResource`, `PecaResource`, `TabuleiroResource`, `RelogioResource`, `KitPecaResource`, `UsuarioCadastroResource`).
- **Corrigir lacunas em DTOs:**
  - [`CupomDescontoRequestDTO`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/DTO/CupomDescontoRequestDTO.java): adicionar `@Size(max = 100)` em `codigo` e `@NotNull` em `tipo`.
- **Proteção contra concorrência de estoque e cupons:**
  - Adicionar `@Version private Long version;` em [`JogoXadrez`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/JogoXadrez.java) e [`CupomDesconto`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/CupomDesconto.java). Em caso de compra simultânea do último item, o Hibernate lança `OptimisticLockException`, automaticamente convertido pelo `GlobalExceptionMappers` em **`409 Conflict`**.

### 6.4. Evolução do Frontend Angular

1. **Atualizar [`problem-details.model.ts`](frontend/src/app/core/models/problem-details.model.ts):**
   ```ts
   export interface ProblemDetails {
     type?: string;
     title?: string;
     status: number;
     detail: string;
     instance?: string;
     timestamp?: string;
     code?: string;
     errorId?: string;
     errors?: FieldError[];
   }
   ```
2. **Endurecer [`error.interceptor.ts`](frontend/src/app/core/interceptors/error.interceptor.ts):**
   - Nunca renderizar `error.error` bruto quando for HTML/string longa (previne vazamento visual).
   - Tratar explicitamente:
     - `error.status === 0`: `"Não foi possível conectar ao servidor. Verifique sua conexão."`
     - `error.status === 409` com `problem?.errors?.length`: delegar ao formulário via `applyServerValidationErrors` (opcionalmente exibindo também o `problem.detail` no SnackBar).
     - `error.status === 503` ou `504`: exibir `problem?.detail` ou mensagem de indisponibilidade temporária.
     - `error.status >= 500`: exibir `problem?.detail` (com `errorId` resumido se presente, ex.: `Ref: a1b2c3d4`) e **nunca** `error.message` do Angular.
3. **Corrigir bugs pontuais nos componentes:**
   - [`checkout.component.ts`](frontend/src/app/features/checkout/checkout.component.ts#L230) e [linha 292](frontend/src/app/features/checkout/checkout.component.ts#L292): trocar `applyServerValidationErrors(this.perfilForm, err)` por `applyServerValidationErrors(this.perfilForm, err.error)`.
   - [`cupom-form.component.ts`](frontend/src/app/features/cupom/cupom-form/cupom-form.component.ts#L146) e demais formulários: aplicar `applyServerValidationErrors(this.form, err.error)` também quando `err.status === 409` e `err.error?.errors?.length`.
   - [`cliente-form.component.ts`](frontend/src/app/features/cliente/cliente-form/cliente-form.component.ts#L197-L227) e [`jogo-xadrez-list.component.ts`](frontend/src/app/features/jogo-xadrez/jogo-xadrez-list/jogo-xadrez-list.component.ts#L201-L212): remover abertura duplicada de `MatSnackBar` já coberta pelo `errorInterceptor`.

---

## 7. Estratégia de Testes (PostgreSQL, H2 e Contrato RFC 7807)

### 7.1. Testes Unitários do Classificador (`DatabaseExceptionClassifierTest`)
Validar sem subir banco:
- Cadeia profunda `ArcUndeclaredThrowableException -> RollbackException -> PersistenceException -> Hibernate ConstraintViolationException(sqlState="23505", constraint="uk_usuario_cpf")` ➔ `UNIQUE_VIOLATION` + `uk_usuario_cpf`.
- `SQLException` pura com SQLState `23503`, `23502`, `22001`, `40P01`, `57014`, `08006`, `53300`.
- `OptimisticLockException` e `PessimisticLockException`.
- Prevenção contra ciclo infinito em `Throwable.getCause()`.

### 7.2. Testes de Integração (`@QuarkusTest` + RestAssured + H2)
Criar uma suíte dedicada `DatabaseExceptionMappingTest` garantindo o contrato HTTP ponta a ponta:
- **409 Unique Violation:** cadastrar dois cupons com o mesmo `codigo` (ou dois usuários com mesmo CPF) e verificar `statusCode(409)`, `contentType("application/problem+json")`, `code == "DB_UNIQUE_VIOLATION"`, `errors[0].field == "codigo"`.
- **409 Foreign Key Violation:** tentar excluir `Usuario` com `Pedido` vinculado e verificar `statusCode(409)`, `code == "DB_FOREIGN_KEY_VIOLATION"`, e que o mock do `KeycloakAdminService.deletarUsuario` **não foi chamado**.
- **422 Bean Validation:** manter 100% dos testes existentes passando (`MaterialResourceTest`, `TemaResourceTest`, etc.).
- **503 Indisponibilidade:** mockar `CarrinhoStore` / repositório lançando `JDBCConnectionException` e verificar `statusCode(503)`, header `Retry-After`, `code == "DB_UNAVAILABLE"`.
- **500 Sanitizado:** forçar `RuntimeException("SELECT * FROM usuario WHERE senha = ...")` em um mock e garantir que o corpo JSON contém `status == 500`, `errorId != null` e **não contém** `"SELECT"`, `"usuario"`, `"hibernate"` ou stack trace.

---

## 8. Roadmap de Execução (Checklist de Refatoração)

### Fase 1 — Infraestrutura de Exceções no Quarkus (Prioridade P0)
- [ ] Converter `FieldError` e `ProblemDetails` para Java `record` (adicionando `code` e `errorId`, mantendo retrocompatibilidade JSON).
- [ ] Criar `ProblemType`, `DatabaseErrorCategory`, `DatabaseErrorInfo`, `DatabaseExceptionClassifier` e `ConstraintMessageRegistry`.
- [ ] Criar `GlobalExceptionMappers` usando `@ServerExceptionMapper` e remover os 3 mappers antigos (`BadRequestExceptionMapper`, `ConstraintViolationExceptionMapper`, `NotFoundExceptionMapper`).
- [ ] Executar `mvn test` para validar que todos os testes existentes de 400, 404, 422 e segurança (`401`/`403`) continuam verdes.

### Fase 2 — Integridade de Banco, Constraints e Transações (Prioridade P1)
- [ ] Adicionar nomes explícitos (`uk_*` e `fk_*`) nas entidades JPA (`Usuario`, `Cliente`, `CupomDesconto`, `Tema`, `Pagamento`, `ListaDesejos`, `Pedido`, `Endereco`).
- [ ] Corrigir ordem de persistência vs Keycloak em `UsuarioServiceImpl.delete()` e `UsuarioServiceImpl.atualizarPerfil()`.
- [ ] Refinar `UsuarioServiceImpl.obterOuCriarUsuarioLocal()` para tratar somente `UNIQUE_VIOLATION`.
- [ ] Corrigir `CupomDescontoRequestDTO` (`@NotNull` em `tipo`, `@Size(max = 100)` em `codigo`).
- [ ] Padronizar `@Transactional` na camada Service e remover duplicatas dos Resources.
- [ ] Configurar timeouts do pool Agroal e perfil `%prod` em `application.properties`.

### Fase 3 — Resiliência de Concorrência e Ajustes no Frontend (Prioridade P2)
- [ ] Adicionar `@Version` em `JogoXadrez` e `CupomDesconto`.
- [ ] Atualizar `ProblemDetails` e endurecer `errorInterceptor` no Angular (tratamento de `0`, `409`, `503`, `504`, `500` com `errorId` e bloqueio de HTML bruto).
- [ ] Corrigir `applyServerValidationErrors` em `checkout.component.ts` e remover SnackBars duplicados.
- [ ] Atualizar [`backend/RFC7807.md`](backend/RFC7807.md) com os novos códigos (`409`, `503`, `504`, `500`) e campos (`code`, `errorId`).

### Fase 4 — Cobertura de Testes (Prioridade P3)
- [ ] Implementar `DatabaseExceptionClassifierTest` (unitário).
- [ ] Implementar `DatabaseExceptionMappingTest` (`@QuarkusTest` + RestAssured).
- [ ] Adicionar testes unitários em Vitest para o `errorInterceptor` cobrindo payloads 409, 503, 500 e HTML bruto.
