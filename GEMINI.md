# Antigravity — Ponte de Regras do Projeto

Este arquivo complementa [`AGENTS.md`](AGENTS.md) apenas com especificidades do cliente **Antigravity** (sem duplicar regras, comandos ou arquitetura).

- **Instruções canônicas compartilhadas:** leia e siga [`AGENTS.md`](AGENTS.md).
- **Abertura do workspace (sem `.git`):** como o diretório atual não possui `.git`, abra o Antigravity com a raiz do workspace em `topicos02-xadrez-main-version-agents` para garantir descoberta automática de `AGENTS.md`, `GEMINI.md`, `.agents/skills/*` e `.agents/plugins/context7/`.
- **Plugins globais ativos e adaptações obrigatórias ao projeto existente:**
  - `backend` (`padrao-quarkus`) e `dba` (`modelagem-banco`): preserve contratos já estabelecidos no repositório — tabelas no singular (`usuario`), colunas de auditoria em português (`data_cadastro`, `data_atualizacao` em `DefaultEntity`), `drop-and-create` + `import.sql` (adoção de Flyway/Liquibase é decisão separada), DTOs polimórficos com herança (`RelogioRequestDTO`, `PagamentoDTO`) e `@Transactional` já presente em resources legados. Para código novo não polimórfico, prefira `record` em DTOs e `@Transactional` na camada `service`.
  - `frontend` (`padrao-frontend`, `design-taste-frontend`): esta aplicação usa **Angular 22 + Angular Material 3 (`material-theme.scss`, `--mat-sys-*`)**; aplique apenas princípios de clareza, acessibilidade e ergonomia — **nunca** copie kits estáticos (`starter.html`, `system.css`), `assets/` avulsos ou hooks `.taste-skill/` sobre o projeto Angular.
  - `revisor`: mantenha a revisão orientada a risco/evidência definida em [`AGENTS.md`](AGENTS.md) e nos prompts em `docs/prompts/`.
- **Customizações locais do workspace:**
  - Skills locais em `.agents/skills/` (`find-skills`, `supabase-postgres-best-practices`, `web-design-guidelines`, `writing-guidelines`).
  - Plugin MCP local do Context7 em `.agents/plugins/context7/` (requer nova sessão do Antigravity aberta na raiz do projeto para ativação das ferramentas MCP).
- **Subagentes no Antigravity:** utilize `invoke_subagent` (`research` somente leitura para auditorias/revisões; `self` para tarefas isoladas), selecionando `Model` conforme o risco (`flash_lite`/`flash` para leitura mecânica; `inherit`/`pro` para segurança, dados e revisão crítica) sem alterar o modelo principal nem configurar proxies ou billing externo.
- **Equivalência no manifest:** este `GEMINI.md` cumpre o papel de ponte específica de cliente (equivalente ao `CLAUDE.md` do manifest do toolkit), evitando arquivos de clientes não utilizados.
