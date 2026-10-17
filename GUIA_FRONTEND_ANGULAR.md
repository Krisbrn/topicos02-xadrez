# 🅰️ Guia Completo do Frontend — Angular 22 & Angular Material

Este documento detalha a estrutura, arquitetura de componentes, interceptors, gerenciamento de estado, utilitários e telas administrativas do frontend localizado em [`xadrez_e_comerce-main_frontend/`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend).

---

## 📂 1. Estrutura de Diretórios (`src/app`)

O projeto segue uma arquitetura modular baseada em **Standalone Components** e **Lazy Loading**:

```text
src/app/
├── app.config.ts           # Configuração global (Router, HttpClient, Interceptors, Material)
├── app.routes.ts           # Definição de todas as rotas com loadComponent (Lazy Loading)
├── core/
│   ├── interceptors/       # authInterceptor, loadingInterceptor, errorInterceptor
│   ├── models/             # Interfaces TypeScript e DTOs espelhando o Backend Java
│   └── services/           # Serviços HTTP injetáveis (providedIn: 'root')
├── layout/
│   └── admin-layout/       # Shell administrativo (Toolbar, Sidenav, Modal de Token JWT)
├── shared/
│   ├── components/         # ConfirmDialogComponent (diálogo genérico de confirmação)
│   ├── directives/         # MaskDirective (máscaras de CPF, CNPJ, CEP, Telefone)
│   ├── utils/              # Filtro sem acentos (table-filter.utils) e erros RFC 7807 (form-error.utils)
│   └── validators/         # CpfValidator (validação algorítmica de dígitos verificadores)
└── features/               # Módulos de negócio (CRUDs administrativos)
    ├── pedido/             # Listagem paginada, filtro por status e detalhes do pedido
    ├── pagamento/          # Listagem e simulação de pagamentos (Confirmar, Recusar, Estornar)
    ├── usuario/            # Gestão de usuários Keycloak (Promover/Remover Admin, Excluir)
    ├── cupom/              # CRUD de Cupons de Desconto (Fixo, Percentual, Frete Grátis)
    ├── fabricante/         # CRUD de Fabricantes
    ├── material/           # CRUD de Materiais
    ├── peca/               # CRUD de Peças Avulsas (consome enums de Cor e TipoPeca)
    ├── kit-peca/           # CRUD de Kits de Peças (FormArray dinâmico de ItemKit)
    ├── tabuleiro/          # CRUD de Tabuleiros
    ├── relogio/            # CRUD Polimórfico de Relógios (Digital vs Analógico)
    ├── jogo-xadrez/        # CRUD de Jogos de Xadrez Completos
    └── cliente/            # CRUD de Clientes (integração com ViaCEP e validação de CPF)
```

---

## 🛡️ 2. Pipeline de Interceptors HTTP (`core/interceptors`)

Registrados em [`app.config.ts`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/app.config.ts), todas as chamadas `HttpClient` passam por três interceptors funcionais em sequência:

```mermaid
sequenceDiagram
    participant Comp as Componente Angular
    participant Auth as authInterceptor
    participant Load as loadingInterceptor
    participant Err as errorInterceptor
    participant API as Quarkus API (:8080)

    Comp->>Auth: HttpRequest
    Auth->>Load: Clona request + Header Authorization: Bearer <token>
    Load->>Err: loadingService.show()
    Err->>API: Envia requisição HTTP
    alt Sucesso (200/201/204)
        API-->>Err: HttpResponse
        Err-->>Load: Repassa resposta
        Load-->>Comp: finalize(() => loadingService.hide())
    else Erro de Validação (422 RFC 7807)
        API-->>Err: 422 ProblemDetails (errors[])
        Err-->>Load: Rejeita sem abrir SnackBar global
        Load-->>Comp: Componente chama applyServerValidationErrors(form, problem)
    else Outros Erros (400/404/409/500)
        API-->>Err: ProblemDetails (detail)
        Err->>Err: Exibe MatSnackBar com problem.detail
        Err-->>Load: throwError
        Load-->>Comp: Finaliza loading
    end
```

1. **[`authInterceptor`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/core/interceptors/auth.interceptor.ts)**: Lê o token armazenado no [`AuthService`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/core/services/auth.service.ts) e adiciona `Authorization: Bearer <token>` (exceto em chamadas para o próprio endpoint de token do Keycloak).
2. **[`loadingInterceptor`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/core/interceptors/loading.interceptor.ts)**: Controla um contador de requisições ativas no [`LoadingService`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/core/services/loading.service.ts), exibindo uma barra de progresso (`<mat-progress-bar>`) no topo do [`AdminLayoutComponent`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/layout/admin-layout/admin-layout.component.html).
3. **[`errorInterceptor`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/core/interceptors/error.interceptor.ts)**: Trata o retorno **RFC 7807 (`ProblemDetails`)**:
   - Se for status `422`, deixa o componente de formulário mapear os erros de cada campo via [`applyServerValidationErrors()`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/shared/utils/form-error.utils.ts).
   - Para demais status de erro, exibe automaticamente um `MatSnackBar` com o campo `detail` retornado pelo Quarkus.

---

## 🧰 3. Utilitários, Diretivas e Validadores Compartilhados (`shared/`)

| Arquivo | Função / Destaque Técnico |
| :--- | :--- |
| [`table-filter.utils.ts`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/shared/utils/table-filter.utils.ts) | Função `createNormalizedFilterPredicate<T>()`: cria um `filterPredicate` para `MatTableDataSource` que ignora maiúsculas/minúsculas, remove acentos/diacríticos (via [`string.utils.ts`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/shared/utils/string.utils.ts)), suporta múltiplos termos separados por espaço e varre objetos aninhados recursivamente. |
| [`form-error.utils.ts`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/shared/utils/form-error.utils.ts) | Função `applyServerValidationErrors(form, problem)`: percorre `problem.errors` (HTTP 422), localiza cada `AbstractControl` no `FormGroup` e aplica `setErrors({ serverError: err.message })`. |
| [`mask.directive.ts`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/shared/directives/mask.directive.ts) | Diretiva `[appMask]` para formatação de inputs em tempo real (`cpf`, `cnpj`, `telefone`, `cep`). |
| [`cpf.validator.ts`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/shared/validators/cpf.validator.ts) | Validador customizado de formulário reativo para CPF brasileiro. |
| [`confirm-dialog.component.ts`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/shared/components/confirm-dialog/confirm-dialog.component.ts) | Modal Material reutilizável antes de ações destrutivas (exclusão, estorno, cancelamento). |

---

## 🖥️ 4. Destaques dos Módulos de Negócio (`features/`)

### 4.1. Relógios Polimórficos (`features/relogio`)
- O [`RelogioFormComponent`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/features/relogio/relogio-form/relogio-form.component.ts) alterna dinamicamente as validações e os campos exibidos no template conforme o valor do campo `tipo` (`'DIGITAL'` ou `'ANALOGICO'`):
  - Quando `DIGITAL`: habilita `incremento`, `displayDuplo`, `temBuzzer` e seleção múltipla de `modoTempo` (carregados de `GET /cliente/modo-tempo`).
  - Quando `ANALOGICO`: habilita `temBandeira`, `necessitaPilha` e seleção de `mecanismo` (carregado de `GET /cliente/mecanismo`).

### 4.2. Montagem de Kits de Peças (`features/kit-peca`)
- O [`KitPecaFormComponent`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/features/kit-peca/kit-peca-form/kit-peca-form.component.ts) utiliza um `FormArray` reativo (`itens`) para adicionar/remover múltiplas peças (`pecaId`) e suas respectivas quantidades (`quantidade`), calculando em tempo real o total de peças adicionadas ao kit.

### 4.3. Jogos de Xadrez Completos (`features/jogo-xadrez`)
- O [`JogoXadrezFormComponent`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/features/jogo-xadrez/jogo-xadrez-form/jogo-xadrez-form.component.ts) carrega em paralelo (`forkJoin`) as listas de Kits de Peças, Tabuleiros e Relógios, permitindo montar o jogo completo e exibindo uma prévia em tempo real do **Custo de Produção Calculado** (soma dos custos de produção do Kit + Tabuleiro + Relógio opcional).

### 4.4. Gestão de Pedidos e Simulação de Pagamentos (`features/pedido` & `features/pagamento`)
- **[`PedidoListComponent`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/features/pedido/pedido-list/pedido-list.component.ts)** e **[`PedidoDetailComponent`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/features/pedido/pedido-detail/pedido-detail.component.ts)**: exibem os itens comprados, snapshot do endereço de entrega, cupom aplicado, resumo financeiro (subtotal, desconto, frete, taxas, total) e permitem atualizar o status do pedido (`PATCH /admin/pedidos/{id}/status`) ou acionar simulações do pagamento vinculado.
- **[`PagamentoListComponent`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/features/pagamento/pagamento-list/pagamento-list.component.ts)**: permite consultar pagamentos por ID ou ID do Pedido e disparar ações de simulação (`confirmar`, `recusar`, `estornar`).

---

## 🧪 5. Testes Unitários no Frontend

O projeto utiliza **Vitest** (`ng test`) para testes unitários:
- [`string.utils.spec.ts`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/shared/utils/string.utils.spec.ts) e [`table-filter.utils.spec.ts`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/shared/utils/table-filter.utils.spec.ts) testam a normalização de acentos e filtragem de tabelas.
- [`kit-peca-list.component.spec.ts`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/features/kit-peca/kit-peca-list/kit-peca-list.component.spec.ts) e [`jogo-xadrez-list.component.spec.ts`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_frontend/src/app/features/jogo-xadrez/jogo-xadrez-list/jogo-xadrez-list.component.spec.ts) testam os componentes de listagem.
