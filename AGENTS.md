# Gambito Store — Xadrez E-Commerce

Instruções compartilhadas do projeto para desenvolvimento assistido por IA. Mantenha este arquivo enxuto; detalhes vivem nos documentos canônicos mapeados abaixo.

## Produto e stack

- **Stack (preservar sem migração implícita):**
  - **Backend (`backend/`):** Java 25, Quarkus `3.32.1`, Maven Wrapper (`./mvnw`), Hibernate ORM + Panache, PostgreSQL 16 (dev) / H2 (testes), Redis 7 (`quarkus-redis-client`), Keycloak `25.0.2` (BFF OIDC + Admin Client), SeaweedFS S3 (`quarkus-amazon-s3`), Hibernate Validator + RFC 7807.
  - **Frontend (`frontend/`):** Angular `22.1.x` (Standalone + Signals + Lazy Loading), Angular Material `22.1.6`, TypeScript `~6.0.2`, Vitest `4.0.8`, Prettier `3.8.1`, npm `12.x`.
  - **Infra local:** Docker Compose em [`backend/docker-compose.yml`](backend/docker-compose.yml) (PostgreSQL 16, Keycloak 25.0.2, SeaweedFS S3, MailHog, Redis 7).

## Comandos canônicos

Execute a partir da raiz do projeto ou do subdiretório indicado. Nenhum comando de verificação publica artefatos, aplica migrations ou conecta em produção.

- **Infra local:** `cd backend && docker compose up -d && ./setup-keycloak-users.sh`
- **Desenvolver backend:** `cd backend && ./mvnw quarkus:dev`
- **Testes backend (H2 offline):** `cd backend && ./mvnw test` (ou `./mvnw test -o` offline)
- **Build/empacotar backend:** `cd backend && ./mvnw package -DskipTests`
- **Instalar frontend:** `cd frontend && npm ci` (ou `npm install`)
- **Desenvolver frontend:** `cd frontend && npm start` (proxy `/api` → `http://localhost:8080`)
- **Typecheck frontend:** `cd frontend && npx tsc -p tsconfig.app.json --noEmit && npx tsc -p tsconfig.spec.json --noEmit`
- **Testes frontend (Vitest):** `cd frontend && npx ng test --watch=false`
- **Build produção frontend:** `cd frontend && npm run build`

## Acordos de trabalho

- Leia código e instruções relevantes antes de editar; separe fatos observados, suposições, decisões e evidências.
- Entregue a menor mudança completa necessária (princípio Ponytail `full`): reutilize serviços, componentes, DTOs, mappers e padrões existentes.
- Preserve alterações locais, validações Bean Validation/RFC 7807, segurança BFF OIDC (`HttpOnly` cookies), acessibilidade e contratos HTTP.
- Não introduza frameworks, abstrações preventivas, troca de ORM/banco, migrações incompatíveis ou reformat em massa sem decisão explícita.
- Defina critérios de aceite e rode checks relevantes antes de concluir; correções exigem reprodução e teste de regressão quando viável.
- Não transforme suposições em fatos nem integrações pendentes em resultados simulados.
- Comunicação concisa no idioma do usuário (estilo Caveman na conversa), preservando clareza total e redação técnica normal em código, documentação e commits.
- Publicação, mensagens externas, custos, serviços novos e ações destrutivas exigem autorização explícita.

## Continuidade e retomada

- Responda perguntas de status e continue trabalho autorizado; bloqueios parciais interrompem apenas tarefas dependentes.
- Antes de assumir arquivos de outro agente/worker, confirme que ele parou e inspecione alterações parciais; nunca tenha dois escritores simultâneos no mesmo arquivo.
- Não repita tentativas idênticas sem nova evidência; respeite limites de tempo, custo e tentativas.
- Em trabalho multi-sessão inacabado, use [`docs/task-handoff.md.template`](docs/task-handoff.md.template) como referência em um registro de tarefa temporário sem transformá-lo em memória permanente. Ao retomar, valide arquivos reais, estado de checkout/processos e checks antes de confiar no handoff.

## Padrões e mapa de documentação

Atualize o documento responsável na mesma mudança que alterar comportamento, comandos, schema, contratos ou fronteiras; não duplique regras entre arquivos.

| Responsabilidade | Documento canônico |
|---|---|
| Arquitetura geral | [`ARQUITETURA_GERAL.md`](ARQUITETURA_GERAL.md) |
| Autenticação BFF OIDC e Keycloak | [`AUTENTICACAO.md`](AUTENTICACAO.md) |
| Camadas, JPA/Panache e regras do backend | [`GUIA_BACKEND_JAVA.md`](GUIA_BACKEND_JAVA.md) |
| Arquitetura, rotas e módulos Angular | [`GUIA_FRONTEND_ANGULAR.md`](GUIA_FRONTEND_ANGULAR.md) |
| Diagnóstico e refatoração de exceções de banco | [`GUIA_REFATORACAO_EXCECOES_BANCO.md`](GUIA_REFATORACAO_EXCECOES_BANCO.md) |
| Rastreabilidade ponta a ponta Front ↔ Back | [`MAPA_DE_INTEGRACAO_API.md`](MAPA_DE_INTEGRACAO_API.md) |
| Storage de imagens S3 / SeaweedFS | [`backend/DECISOES_STORAGE_IMAGENS.md`](backend/DECISOES_STORAGE_IMAGENS.md) |
| Padrão de erros HTTP RFC 7807 | [`backend/RFC7807.md`](backend/RFC7807.md) |
| README e tarefas do backend | [`backend/README.md`](backend/README.md), [`backend/TASK.md`](backend/TASK.md) |
| README do frontend | [`frontend/README.md`](frontend/README.md) |

## Skills, ferramentas e memória

Verifique disponibilidade real antes de depender de uma ferramenta; presença em disco não prova execução.

- **Skills locais em `.agents/skills/`** (carregadas sob demanda):
  - `supabase-postgres-best-practices`: consultar antes de mudanças de schema, SQL, índices, queries ou segurança PostgreSQL (preservando Hibernate/Panache e PostgreSQL local, sem adotar Supabase).
  - `web-design-guidelines`: revisar telas, acessibilidade, foco, formulários e estados antes de concluir mudanças de UI.
  - `writing-guidelines`: revisar documentação e prosa técnica.
  - `find-skills`: descobrir skills adicionais apenas quando houver lacuna concreta.
- **Skills/plugins globais Antigravity** (`modelagem-banco`, `padrao-quarkus`, `padrao-frontend`, `design-taste-frontend`): já ativos via plugins globais; não duplicar aqui.
- **Context7:** configurado em `.agents/plugins/context7/` para consultas de APIs por versão (resolver identificador → consultar um conceito por vez, sem enviar segredos/código privado). Se indisponível na sessão, consultar documentação oficial e registrar a limitação.
- **Graphify:** exclusões mantidas em [`.graphifyignore`](.graphifyignore); gerar/consultar grafo apenas quando a CLI global estiver instalada.
- **Revisão de segurança e melhoria de harness:** prompts reutilizáveis em [`docs/prompts/security-review.md`](docs/prompts/security-review.md) (read-only, relatório privado fora do repo) e [`docs/prompts/harness-improvement.md`](docs/prompts/harness-improvement.md) (adaptação nativa inspirada no Harness2).
- **Memória em camadas:** índice curto neste arquivo; detalhes carregados sob demanda nos documentos canônicos acima. Entradas duráveis registram fonte, última verificação e gatilho de invalidação.

## Delegação, revisão e Git

- **Sem bloqueadores Git por padrão:** não adicionar hooks `pre-commit`/`pre-push`, bloqueios de push ou exigência obrigatória de worktree; checks são explícitos.
- **Delegação proporcional:** execute diretamente mudanças simples. Delegue para subagentes quando isolamento de contexto, especialização ou paralelismo independente justificarem.
- **Seleção dinâmica de capacidade:** preserve o modelo principal e a autenticação da sessão. Em subagentes, escolha o menor nível compatível com o risco (ex.: `flash_lite`/`flash` para inventário e buscas; `inherit`/`pro` para arquitetura, segurança, dados e revisão crítica).
- **Propriedade e concorrência:** apenas tarefas independentes rodam em paralelo, com conjuntos disjuntos de arquivos graváveis; um escritor por arquivo; o coordenador valida diffs, lockfiles, configs compartilhadas e integração. Revisores são somente leitura.
- **Revisão orientada a risco e evidência:** mudanças não triviais passam por revisão independente quando disponível, cobrindo o diff exato, chamadores, contratos e testes. Encerre quando achados relevantes forem resolvidos ou explicitamente endereçados, os checks passarem e os riscos residuais estiverem registrados.
