# 🅰️ Guia Completo do Frontend — Angular 22 & Angular Material

Este documento detalha a estrutura, arquitetura de componentes, autenticação BFF, guards, interceptors, upload e visualização de imagens, utilitários e telas do frontend localizado em [`frontend/`](frontend).

---

## 📂 1. Estrutura de Diretórios (`frontend/src/app`)

O projeto segue uma arquitetura modular baseada em **Standalone Components**, **Angular Signals** e **Lazy Loading**:

```text
frontend/src/app/
├── app.config.ts           # Configuração global (provideAppInitializer, Router, HttpClient, Interceptors, Material)
├── app.routes.ts           # Rotas protegidas por Guards com loadComponent (Lazy Loading)
├── core/
│   ├── guards/             # rootRedirectGuard, loginGuard, authGuard, emObrasGuard
│   ├── interceptors/       # authInterceptor (cookies HttpOnly), loadingInterceptor, errorInterceptor
│   ├── models/             # Interfaces TypeScript e DTOs espelhando o Backend Java
│   └── services/           # AuthService (BFF) e serviços HTTP injetáveis (providedIn: 'root')
├── layout/
│   └── admin-layout/       # Shell administrativo (Toolbar, Sidenav, perfil do usuário e logout BFF)
├── shared/
│   ├── components/         # ConfirmDialog, ImageUpload, ImageThumbnail, ImagePreviewDialog
│   ├── directives/         # MaskDirective (máscaras de CPF, CNPJ, CEP, Telefone)
│   ├── utils/              # table-filter.utils, string.utils, form-error.utils, image-url.utils
│   └── validators/         # CpfValidator (validação algorítmica de dígitos verificadores)
└── features/
    ├── auth/login/         # Tela /login (Angular Material) que inicia o fluxo BFF (/api/auth/login)
    ├── em-obras/           # Tela /em-obras exibida para usuários autenticados sem role ADMIN (ex.: CLIENTE)
    ├── pedido/             # Listagem paginada, filtro por status e detalhes do pedido
    ├── pagamento/          # Listagem e simulação de pagamentos (Confirmar, Recusar, Estornar)
    ├── usuario/            # Gestão de usuários Keycloak (Promover/Remover Admin, Excluir)
    ├── cupom/              # CRUD de Cupons de Desconto (Fixo, Percentual, Frete Grátis)
    ├── fabricante/         # CRUD de Fabricantes
    ├── material/           # CRUD de Materiais
    ├── peca/               # CRUD de Peças Avulsas + upload/exibição de imagem S3
    ├── kit-peca/           # CRUD de Kits de Peças (FormArray de ItemKit) + upload/exibição de imagem S3
    ├── tabuleiro/          # CRUD de Tabuleiros + upload/exibição de imagem S3
    ├── relogio/            # CRUD Polimórfico de Relógios (Digital vs Analógico) + upload/exibição de imagem S3
    ├── jogo-xadrez/        # CRUD de Jogos de Xadrez Completos + upload/exibição de imagem S3
    └── cliente/            # CRUD legado de Clientes (integração ViaCEP e validação de CPF — fora das rotas ativas)
```

---

## 🔐 2. Inicialização, Sessão BFF e Proteção de Rotas (`core/guards`)

A autenticação é totalmente centralizada no backend Quarkus (consulte [AUTENTICACAO.md](AUTENTICACAO.md)):

- **Bootstrap (`provideAppInitializer`)**: em [`app.config.ts`](frontend/src/app/app.config.ts#L21), `AuthService.init()` consulta `GET /api/auth/me` antes de ativar as rotas e popula os signals `authenticatedSignal` e `currentUserSignal` em [`AuthService`](frontend/src/app/core/services/auth.service.ts).
- **Login / Logout**: `AuthService.login()` navega para `/api/auth/login` e `AuthService.logout()` limpa os signals locais e navega para `/api/auth/logout`.
- **Guards ([`auth.guard.ts`](frontend/src/app/core/guards/auth.guard.ts))**:
  - `rootRedirectGuard` (`/`): anônimo → `/login`; `ADMIN` → `/admin/pedidos`; demais perfis (`CLIENTE`) → `/em-obras`.
  - `loginGuard` (`/login`): libera anônimos e redireciona usuários já autenticados.
  - `authGuard` (`/admin/**`, `canActivate` e `canActivateChild`): exige sessão ativa com role `ADMIN`.
  - `emObrasGuard` (`/em-obras`): permite usuários autenticados sem `ADMIN`.

---

## 🛡️ 3. Pipeline de Interceptors HTTP (`core/interceptors`)

Registrados em [`app.config.ts`](frontend/src/app/app.config.ts#L23-L26), todas as chamadas `HttpClient` passam por três interceptors funcionais em sequência:

```mermaid
sequenceDiagram
    participant Comp as Componente Angular
    participant Auth as authInterceptor
    participant Load as loadingInterceptor
    participant Err as errorInterceptor
    participant Proxy as Proxy Vite (/api -> :8080)
    participant API as Quarkus BFF/API (:8080)

    Comp->>Auth: HttpRequest (/api/**)
    Auth->>Load: Clona request (withCredentials: true + X-Requested-With)
    Load->>Err: loadingService.show()
    Err->>Proxy: Envia requisição same-origin (:4200)
    Proxy->>API: Encaminha sem prefixo /api + Cookie HttpOnly
    alt Sucesso (200/201/204)
        API-->>Err: HttpResponse
        Err-->>Load: Repassa resposta
        Load-->>Comp: finalize(() => loadingService.hide())
    else Sessão Expirada (401/499)
        API-->>Err: 401/499
        Err-->>Auth: Não abre SnackBar redundante
        Auth->>Auth: clearSession() + navega para /login?expired=true
    else Erro de Validação (422 RFC 7807)
        API-->>Err: 422 ProblemDetails (errors[])
        Err-->>Load: Rejeita sem abrir SnackBar global
        Load-->>Comp: Componente chama applyServerValidationErrors(form, problem)
    else Outros Erros (400/403/404/500)
        API-->>Err: ProblemDetails (detail)
        Err->>Err: Exibe MatSnackBar com mensagem amigável / problem.detail
        Err-->>Load: throwError
        Load-->>Comp: Finaliza loading
    end
```

1. **[`authInterceptor`](frontend/src/app/core/interceptors/auth.interceptor.ts)**: Para requisições destinadas à API (`req.url.startsWith('/api')`, ignorando serviços externos como ViaCEP), anexa `withCredentials: true` (envio de cookies `HttpOnly`) e `X-Requested-With: XMLHttpRequest` (impede auto-redirect `302` do Quarkus em XHR). Em respostas `401`/`499` (exceto `/auth/me`), limpa a sessão e redireciona para `/login?expired=true`.
2. **[`loadingInterceptor`](frontend/src/app/core/interceptors/loading.interceptor.ts)**: Controla um contador de requisições ativas no [`LoadingService`](frontend/src/app/core/services/loading.service.ts), exibindo uma `<mat-progress-bar>` no topo do [`AdminLayoutComponent`](frontend/src/app/layout/admin-layout/admin-layout.component.html).
3. **[`errorInterceptor`](frontend/src/app/core/interceptors/error.interceptor.ts)**: Trata o retorno **RFC 7807 (`ProblemDetails`)**:
   - Ignora `422` (tratado por [`applyServerValidationErrors()`](frontend/src/app/shared/utils/form-error.utils.ts)) e `401`/`499` (tratados pelo `authInterceptor`).
   - Exibe mensagem dedicada para `403 Forbidden` e, para os demais erros, exibe `problem.detail` em um `MatSnackBar`.

---

## 🧰 4. Componentes, Utilitários, Diretivas e Validadores Compartilhados (`shared/`)

| Arquivo | Função / Destaque Técnico |
| :--- | :--- |
| [`image-upload.component.ts`](frontend/src/app/shared/components/image-upload/image-upload.component.ts) | Componente reutilizável de seleção, drag-and-drop, pré-visualização, validação (JPG/PNG/WebP até 5 MB) e remoção de imagem integrado aos formulários de catálogo. |
| [`image-thumbnail.component.ts`](frontend/src/app/shared/components/image-thumbnail/image-thumbnail.component.ts) | Miniatura padronizada para tabelas administrativas com fallback visual quando o item não possui imagem e suporte a abertura do modal de pré-visualização. |
| [`image-preview-dialog.component.ts`](frontend/src/app/shared/components/image-preview-dialog/image-preview-dialog.component.ts) | Modal Angular Material para visualização ampliada de imagens (incluindo galeria/componentes associados em Jogos de Xadrez). |
| [`image-url.utils.ts`](frontend/src/app/shared/utils/image-url.utils.ts) | Resolve caminhos relativos retornados pelo backend (`/cliente/.../imagem`) com o prefixo `environment.apiUrl` (`/api`) e aplica cache-busting após upload. |
| [`confirm-dialog.component.ts`](frontend/src/app/shared/components/confirm-dialog/confirm-dialog.component.ts) | Modal Material reutilizável antes de ações destrutivas (exclusão, estorno, cancelamento). |
| [`table-filter.utils.ts`](frontend/src/app/shared/utils/table-filter.utils.ts) | `createNormalizedFilterPredicate<T>()`: `filterPredicate` para `MatTableDataSource` que ignora caixa e acentos (via [`string.utils.ts`](frontend/src/app/shared/utils/string.utils.ts)), aceita múltiplos termos e varre objetos aninhados recursivamente. |
| [`form-error.utils.ts`](frontend/src/app/shared/utils/form-error.utils.ts) | `applyServerValidationErrors(form, problem)`: percorre `problem.errors` (HTTP 422), localiza cada `AbstractControl` e aplica `setErrors({ serverError: err.message })`. |
| [`mask.directive.ts`](frontend/src/app/shared/directives/mask.directive.ts) | Diretiva `[appMask]` para formatação em tempo real (`cpf`, `cnpj`, `telefone`, `cep`). |
| [`cpf.validator.ts`](frontend/src/app/shared/validators/cpf.validator.ts) | Validador customizado de formulário reativo para CPF brasileiro. |

---

## 🖥️ 5. Destaques dos Módulos de Negócio (`features/`)

### 5.1. Upload e Visualização de Imagens nos Módulos de Catálogo
- Os 5 módulos de produtos com suporte a imagem (**Peças**, **Kits de Peças**, **Tabuleiros**, **Relógios** e **Jogos de Xadrez**) possuem:
  - Coluna de miniatura clicável (`app-image-thumbnail` + `ImagePreviewDialogComponent`) nas listagens.
  - Componente `app-image-upload` nos formulários de cadastro/edição, enviando `FormData` via `PATCH /api/admin/{recurso}/{id}/imagem` e removendo via `DELETE /api/admin/{recurso}/{id}/imagem`.

### 5.2. Relógios Polimórficos (`features/relogio`)
- O [`RelogioFormComponent`](frontend/src/app/features/relogio/relogio-form/relogio-form.component.ts) alterna dinamicamente validações e campos conforme `tipo` (`'DIGITAL'` ou `'ANALOGICO'`):
  - `DIGITAL`: `incremento`, `displayDuplo`, `temBuzzer` e múltipla seleção de `modoTempo` (`GET /api/cliente/modo-tempo`).
  - `ANALOGICO`: `temBandeira`, `necessitaPilha` e `mecanismo` (`GET /api/cliente/mecanismo`).

### 5.3. Montagem de Kits de Peças (`features/kit-peca`)
- O [`KitPecaFormComponent`](frontend/src/app/features/kit-peca/kit-peca-form/kit-peca-form.component.ts) utiliza um `FormArray` reativo (`itens`) para adicionar/remover peças (`pecaId`) e quantidades (`quantidade`), calculando o total em tempo real.

### 5.4. Jogos de Xadrez Completos (`features/jogo-xadrez`)
- O [`JogoXadrezFormComponent`](frontend/src/app/features/jogo-xadrez/jogo-xadrez-form/jogo-xadrez-form.component.ts) carrega em paralelo (`forkJoin`) Kits de Peças, Tabuleiros e Relógios, exibindo prévia em tempo real do **Custo de Produção Calculado**.

### 5.5. Gestão de Pedidos e Simulação de Pagamentos (`features/pedido` & `features/pagamento`)
- [`PedidoListComponent`](frontend/src/app/features/pedido/pedido-list/pedido-list.component.ts) e [`PedidoDetailComponent`](frontend/src/app/features/pedido/pedido-detail/pedido-detail.component.ts): exibem itens, snapshot do endereço, cupom, resumo financeiro, alteração de status (`PATCH /api/admin/pedidos/{id}/status`) e simulação de pagamento.
- [`PagamentoListComponent`](frontend/src/app/features/pagamento/pagamento-list/pagamento-list.component.ts): consulta pagamentos por ID ou ID do Pedido e dispara ações de simulação (`confirmar`, `recusar`, `estornar`).

---

## 🧪 6. Testes Unitários no Frontend

O projeto utiliza **Vitest** (`npm test` / `ng test`) para testes unitários:
- **Autenticação e Segurança**: [`auth.service.spec.ts`](frontend/src/app/core/services/auth.service.spec.ts), [`auth.interceptor.spec.ts`](frontend/src/app/core/interceptors/auth.interceptor.spec.ts) e [`auth.guard.spec.ts`](frontend/src/app/core/guards/auth.guard.spec.ts).
- **Imagens e Utilitários**: [`image-upload.component.spec.ts`](frontend/src/app/shared/components/image-upload/image-upload.component.spec.ts), [`image-url.utils.spec.ts`](frontend/src/app/shared/utils/image-url.utils.spec.ts), [`string.utils.spec.ts`](frontend/src/app/shared/utils/string.utils.spec.ts) e [`table-filter.utils.spec.ts`](frontend/src/app/shared/utils/table-filter.utils.spec.ts).
- **Componentes de Listagem e Raiz**: [`app.spec.ts`](frontend/src/app/app.spec.ts), [`kit-peca-list.component.spec.ts`](frontend/src/app/features/kit-peca/kit-peca-list/kit-peca-list.component.spec.ts) e [`jogo-xadrez-list.component.spec.ts`](frontend/src/app/features/jogo-xadrez/jogo-xadrez-list/jogo-xadrez-list.component.spec.ts).
