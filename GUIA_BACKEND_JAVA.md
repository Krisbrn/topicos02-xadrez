# ☕ Guia Completo do Backend — Java 25 & Quarkus 3.32.1

Este documento detalha a arquitetura interna, modelagem de domínio, regras de negócio, autenticação BFF OIDC, armazenamento de imagens em SeaweedFS (S3), tratamento de exceções e estrutura de pacotes do backend localizado em [`backend/`](backend).

---

## 📂 1. Estrutura de Pacotes (`br.unitins.tp1.xadrez.e.comerce`)

O backend segue uma arquitetura em camadas bem definida:

| Pacote | Responsabilidade | Exemplos Principais |
| :--- | :--- | :--- |
| [`model/`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model) | Entidades JPA e Enums de domínio. Todas as entidades herdam de [`DefaultEntity`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/DefaultEntity.java). | [`JogoXadrez`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/JogoXadrez.java), [`Relogio`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/Relogio.java), [`KitPeca`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/KitPeca.java), [`Pedido`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/Pedido.java), [`Pagamento`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/Pagamento.java) |
| [`DTO/`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/DTO) | Objetos de transferência de dados (`RequestDTO`, `ResponseDTO` para Admin, `ClienteResponseDTO` para público e DTOs de sessão BFF). | [`AuthSessionResponseDTO`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/DTO/AuthSessionResponseDTO.java), [`JogoXadrezRequestDTO`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/DTO/JogoXadrezRequestDTO.java), [`RelogioRequestDTO`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/DTO/RelogioRequestDTO.java), [`PedidoResponseDTO`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/DTO/PedidoResponseDTO.java) |
| [`mapper/`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/mapper) | Conversores estáticos entre Entidades e DTOs (isolando campos administrativos como `custoProducao` e derivando `imagemUrl` a partir de `imageKey`). | [`JogoXadrezMapper`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/mapper/JogoXadrezMapper.java), [`RelogioMapper`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/mapper/RelogioMapper.java), [`PedidoMapper`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/mapper/PedidoMapper.java) |
| [`repository/`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/repository) | Classes `@ApplicationScoped` implementando `PanacheRepository<T>` com consultas customizadas HQL/Panache. | [`PedidoRepository`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/repository/PedidoRepository.java), [`RelogioRepository`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/repository/RelogioRepository.java), [`UsuarioRepository`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/repository/UsuarioRepository.java) |
| [`service/`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service) | Interfaces e implementações (`*ServiceImpl`) com regras de negócio, integrações Keycloak Admin e Storage S3. | [`PedidoServiceImpl`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/PedidoServiceImpl.java), [`PagamentoServiceImpl`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/PagamentoServiceImpl.java), [`KeycloakAdminService`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/KeycloakAdminService.java), [`StorageServiceImpl`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/StorageServiceImpl.java) |
| [`resource/`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/resource) | Controladores Jakarta REST (`@Path`), divididos em BFF (`/auth/*`), Admin (`/admin/*`), Cliente logado (`/me/*`) e Público (`/cliente/*`). | [`AuthResource`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/resource/AuthResource.java), [`RelogioResource`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/resource/RelogioResource.java), [`PedidoResource`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/resource/PedidoResource.java), [`MeResource`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/resource/MeResource.java) |
| [`exception/`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/exception) | Modelo [`ProblemDetails`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/exception/ProblemDetails.java) e `ExceptionMappers` para o padrão RFC 7807. | [`ConstraintViolationExceptionMapper`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/exception/mapper/ConstraintViolationExceptionMapper.java), [`BadRequestExceptionMapper`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/exception/mapper/BadRequestExceptionMapper.java), [`NotFoundExceptionMapper`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/exception/mapper/NotFoundExceptionMapper.java) |
| [`util/`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/util) | Utilitários financeiros e montagem de respostas HTTP de imagens (ETag / Cache-Control). | [`MoneyUtil`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/util/MoneyUtil.java), [`ImageResponseUtil`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/util/ImageResponseUtil.java) |

---

## 🧩 2. Modelagem de Domínio e Estratégias JPA

### 2.1. Superclasse Base (`DefaultEntity`)
Todas as entidades estendem [`DefaultEntity`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/DefaultEntity.java), que provê:
- `id` (`Long`, `@GeneratedValue(strategy = GenerationType.IDENTITY)`)
- `dataCadastro` (`LocalDateTime`, preenchido via `@PrePersist`)
- `dataAtualizacao` (`LocalDateTime`, atualizado via `@PreUpdate`)

### 2.2. Diagrama de Classes do Domínio Principal

```mermaid
classDiagram
    class DefaultEntity {
        <<MappedSuperclass>>
        +Long id
        +LocalDateTime dataCadastro
        +LocalDateTime dataAtualizacao
    }

    class Fabricante {
        +String nome
        +String cnpj
        +String telefone
    }

    class Material {
        +String nome
    }

    class Peca {
        +CorPeca cor
        +TipoPeca tipo
        +double diametroCm
        +double alturaCm
        +String imageKey
    }

    class KitPeca {
        +BigDecimal custoProducao
        +String imageKey
    }

    class ItemKit {
        +int quantidade
    }

    class Tabuleiro {
        +String tamanho
        +BigDecimal custoProducao
        +String imageKey
    }

    class Relogio {
        <<abstract - JOINED>>
        +String modelo
        +String dimensoes
        +BigDecimal custoProducao
        +String imageKey
    }

    class RelogioDigital {
        +int incremento
        +boolean displayDuplo
        +boolean temBuzzer
        +List~ModoTempo~ modoTempo
    }

    class RelogioAnalogico {
        +boolean temBandeira
        +boolean necessitaPilha
        +Mecanismo mecanismo
    }

    class JogoXadrez {
        +String nome
        +double preco
        +BigDecimal custoProducao
        +String descricao
        +int estoqueDisponivel
        +String imageKey
    }

    Relogio <|-- RelogioDigital
    Relogio <|-- RelogioAnalogico
    KitPeca "1" *-- "*" ItemKit : cascade ALL
    ItemKit "*" --> "1" Peca
    Peca "*" --> "1" Material
    Tabuleiro "*" --> "1" Material
    Tabuleiro "*" --> "1" Fabricante
    KitPeca "*" --> "1" Fabricante
    Relogio "*" --> "1" Fabricante
    JogoXadrez "*" --> "1" KitPeca
    JogoXadrez "*" --> "1" Tabuleiro
    JogoXadrez "*" --> "0..1" Relogio
```

### 2.3. Polimorfismo no Banco de Dados e nos DTOs

1. **Hierarquia de Relógios (`InheritanceType.JOINED`)**:
   - A classe abstrata [`Relogio`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/Relogio.java) gera a tabela base `relogio` (incluindo `image_key`) e possui duas subclasses com tabelas próprias ligadas por chave primária/estrangeira:
     - [`RelogioDigital`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/RelogioDigital.java) (tabela `relogio_digital` + coleção `relogio_digital_modo_tempo`).
     - [`RelogioAnalogico`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/RelogioAnalogico.java) (tabela `relogio_analogico`).
   - Na camada REST, [`RelogioRequestDTO`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/DTO/RelogioRequestDTO.java) usa `@JsonTypeInfo` e `@JsonSubTypes` do Jackson com a propriedade discriminadora `"tipo"` (`"DIGITAL"` ou `"ANALOGICO"`), instanciando automaticamente [`RelogioDigitalRequestDTO`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/DTO/RelogioDigitalRequestDTO.java) ou [`RelogioAnalogicoRequestDTO`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/DTO/RelogioAnalogicoRequestDTO.java).

2. **Hierarquia de Pagamentos (`InheritanceType.SINGLE_TABLE`)**:
   - A classe abstrata [`Pagamento`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/Pagamento.java) armazena todas as modalidades na tabela `pagamento`:
     - [`PagamentoPix`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/PagamentoPix.java) (`chavePix`)
     - [`PagamentoBoleto`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/PagamentoBoleto.java) (`linhaDigitavel`, `dataVencimento`)
     - [`PagamentoCartaoCredito`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/PagamentoCartaoCredito.java) (`bandeira`, `parcelas`, `nomeTitular`, `ultimosDigitos`)
     - [`PagamentoCartaoDebito`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/PagamentoCartaoDebito.java) (`banco`, `nomeTitular`, `ultimosDigitos`)

3. **E-commerce: Usuário, Pedido, Endereço Snapshot e Cupom**:
   - [`Pedido`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/Pedido.java) embute um [`EnderecoPedido`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/EnderecoPedido.java) (`@Embedded`) como snapshot imutável do [`Endereco`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/Endereco.java) do usuário no momento da compra.

---

## ⚙️ 3. Principais Regras de Negócio e Integrações nos Services

1. **Cálculo Automático do Custo de Produção do Jogo Completo ([`JogoXadrezMapper`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/mapper/JogoXadrezMapper.java))**:
   - Ao cadastrar ou atualizar um [`JogoXadrez`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/JogoXadrez.java), o `custoProducao` é calculado automaticamente:
     $$\text{custoProducao} = \text{kitPeca.custoProducao} + \text{tabuleiro.custoProducao} + (\text{relogio} \neq \text{null} ? \text{relogio.custoProducao} : 0)$$
   - `kitPecaId` e `tabuleiroId` são obrigatórios; `relogioId` é opcional.

2. **Exclusão Segura e Integridade Referencial ([`KitPecaServiceImpl`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/KitPecaServiceImpl.java), [`TabuleiroServiceImpl`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/TabuleiroServiceImpl.java), [`RelogioServiceImpl`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/RelogioServiceImpl.java))**:
   - Ao excluir um Kit de Peças, Tabuleiro ou Relógio vinculado a algum `JogoXadrez`, o serviço desvincula a referência antes de remover a entidade para evitar erro de chave estrangeira e também remove eventual imagem órfã no S3.

3. **Armazenamento de Imagens S3 / SeaweedFS ([`StorageServiceImpl`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/StorageServiceImpl.java) e [`ImageResponseUtil`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/util/ImageResponseUtil.java))**:
   - Anotado com `@Startup` + `@PostConstruct`: garante a existência do bucket `chess-products` no SeaweedFS (`http://localhost:8333`) ao inicializar a aplicação quando `app.s3.auto-create-bucket=true` (desabilitado nos testes em `src/test/resources/application.properties`).
   - Valida presença do arquivo, limite máximo de **5 MB** e tipos MIME (`image/jpeg`, `image/png`, `image/webp`).
   - Gera chaves isoladas por entidade (`products/{recurso}/{id}/{uuid}.{ext}`), faz substituição segura (upload antes de deletar a imagem anterior) e remove o objeto S3 ao excluir a entidade.
   - Leitura pública (`GET /cliente/{recurso}/{id}/imagem`) inclui `Content-Type`, `ETag` e `Cache-Control: no-cache` via [`ImageResponseUtil`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/util/ImageResponseUtil.java).
   - Consulte [`backend/DECISOES_STORAGE_IMAGENS.md`](backend/DECISOES_STORAGE_IMAGENS.md) para detalhes completos.

4. **Ciclo de Vida de Pedidos e Cupons ([`PedidoServiceImpl`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/PedidoServiceImpl.java))**:
   - O usuário só pode fechar um pedido se `usuario.isCadastroCompleto()` for `true` (retorna HTTP `412 Precondition Failed` caso contrário).
   - O pedido inicia com status `AGUARDANDO_PAGAMENTO`.
   - O frete padrão é `R$ 20,00` (zerado para cupom `FRETEGRATIS`), as taxas são `5%` do subtotal, e o desconto segue [`TipoCupomDesconto`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/TipoCupomDesconto.java) (`FIXO`, `PERCENTUAL`, `FRETEGRATIS`).
   - Validações de cupom: verifica se está ativo, dentro da `dataValidade`, se `usosRealizados < usoMaximo` e se é de uso único `porUsuario`.

5. **Processamento e Simulação de Pagamentos ([`PagamentoServiceImpl`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/PagamentoServiceImpl.java))**:
   - Cartões de crédito e débito têm o número mascarado (apenas os últimos 4 dígitos são persistidos; o CVV nunca é salvo).
   - **Simular Confirmação**: pagamento → `AUTORIZADO`, preenche `dataConfirmacao`, pedido → `PAGO` e incrementa `usosRealizados` do cupom.
   - **Simular Recusa**: pagamento → `RECUSADO` e pedido permanece em `AGUARDANDO_PAGAMENTO`.
   - **Simular Estorno**: pagamento e pedido → `ESTORNADO`.

6. **Autenticação BFF OIDC e Gestão Keycloak ([`AuthResource`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/resource/AuthResource.java), [`KeycloakAdminService`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/KeycloakAdminService.java), [`UsuarioServiceImpl`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/UsuarioServiceImpl.java))**:
   - `quarkus-oidc` configurado em modo `hybrid` ([`application.properties`](backend/src/main/resources/application.properties#L15-L44)) atua como **BFF OIDC** (Authorization Code + PKCE `S256`, cookies `HttpOnly; SameSite=Lax`, refresh automático e RP-Initiated Logout em `/auth/logout`) e **Resource Server** (Bearer JWT).
   - [`AuthResource`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/resource/AuthResource.java) expõe `GET /auth/me` (`@PermitAll`) e `GET /auth/login` (`@Authenticated`).
   - [`UsuarioServiceImpl`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/UsuarioServiceImpl.java) realiza provisionamento Just-In-Time (JIT) na tabela local `usuario` a partir do claim `sub` do JWT.
   - [`KeycloakAdminService`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/KeycloakAdminService.java) usa `CLIENT_CREDENTIALS` para listar usuários, promover/rebaixar administradores (`POST /admin/usuarios/{id}/promover` e `/remover`) e excluir contas no Keycloak.
   - Consulte [`AUTENTICACAO.md`](AUTENTICACAO.md) para detalhes completos de segurança.

---

## 🚨 4. Padronização de Erros (RFC 7807 Problem Details)

Todas as respostas de erro seguem a especificação **RFC 7807** (`Content-Type: application/problem+json`), implementada em [`ProblemDetails`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/exception/ProblemDetails.java):

| Mapper | Exceção Capturada | Status HTTP | Comportamento |
| :--- | :--- | :---: | :--- |
| [`ConstraintViolationExceptionMapper`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/exception/mapper/ConstraintViolationExceptionMapper.java) | `ConstraintViolationException` | `422 Unprocessable Entity` | Extrai cada violação do Bean Validation em uma lista de [`FieldError`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/exception/FieldError.java) (`field`, `message`). |
| [`BadRequestExceptionMapper`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/exception/mapper/BadRequestExceptionMapper.java) | `BadRequestException` | `400 Bad Request` | Retorna `title: "Bad Request"` e a mensagem de negócio/upload em `detail`. |
| [`NotFoundExceptionMapper`](backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/exception/mapper/NotFoundExceptionMapper.java) | `NotFoundException` | `404 Not Found` | Retorna `title: "Not Found"` e a mensagem em `detail`. |

---

## 🧪 5. Testes Automatizados no Backend

Localizados em [`backend/src/test/java/br/unitins/tp1/xadrez/e/comerce/`](backend/src/test/java/br/unitins/tp1/xadrez/e/comerce):
- Utilizam `@QuarkusTest`, **RestAssured**, `@TestSecurity` (`quarkus-test-security`), Mockito e banco em memória **H2** configurado em [`backend/src/test/resources/application.properties`](backend/src/test/resources/application.properties) (com `app.s3.auto-create-bucket=false` para execução offline).
- Cobrem resources de catálogo/admin/cliente/me, autenticação BFF ([`AuthResourceTest`](backend/src/test/java/br/unitins/tp1/xadrez/e/comerce/resource/AuthResourceTest.java)), upload/leitura de imagens ([`ComponenteImagemResourceTest`](backend/src/test/java/br/unitins/tp1/xadrez/e/comerce/resource/ComponenteImagemResourceTest.java), [`StorageServiceImplTest`](backend/src/test/java/br/unitins/tp1/xadrez/e/comerce/service/StorageServiceImplTest.java)) e regras de negócio de pedidos, pagamentos, endereços e usuários.
- Para executar a suíte de testes:
  ```bash
  cd backend
  ./mvnw test
  ```
