# ☕ Guia Completo do Backend — Java 25 & Quarkus 3.32.1

Este documento detalha a arquitetura interna, modelagem de domínio, regras de negócio, tratamento de exceções e estrutura de pacotes do backend localizado em [`xadrez_e_comerce-main_backend/`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend).

---

## 📂 1. Estrutura de Pacotes (`br.unitins.tp1.xadrez.e.comerce`)

O backend segue uma arquitetura em camadas bem definida:

| Pacote | Responsabilidade | Exemplos Principais |
| :--- | :--- | :--- |
| [`model/`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model) | Entidades JPA e Enums de domínio. Todas as entidades herdam de [`DefaultEntity`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/DefaultEntity.java). | [`JogoXadrez`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/JogoXadrez.java), [`Relogio`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/Relogio.java), [`KitPeca`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/KitPeca.java), [`Pedido`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/Pedido.java), [`Pagamento`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/Pagamento.java) |
| [`DTO/`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/DTO) | Objetos de transferência de dados (`RequestDTO`, `ResponseDTO` para Admin e `ClienteResponseDTO` para público). | [`JogoXadrezRequestDTO`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/DTO/JogoXadrezRequestDTO.java), [`RelogioRequestDTO`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/DTO/RelogioRequestDTO.java), [`PedidoResponseDTO`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/DTO/PedidoResponseDTO.java) |
| [`mapper/`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/mapper) | Conversores estáticos entre Entidades e DTOs (isolando campos administrativos como `custoProducao` dos DTOs públicos). | [`JogoXadrezMapper`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/mapper/JogoXadrezMapper.java), [`RelogioMapper`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/mapper/RelogioMapper.java), [`PedidoMapper`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/mapper/PedidoMapper.java) |
| [`repository/`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/repository) | Classes `@ApplicationScoped` implementando `PanacheRepository<T>` com consultas customizadas HQL/Panache. | [`PedidoRepository`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/repository/PedidoRepository.java), [`RelogioRepository`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/repository/RelogioRepository.java), [`UsuarioRepository`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/repository/UsuarioRepository.java) |
| [`service/`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service) | Interfaces e implementações (`*ServiceImpl`) contendo regras de negócio, validações e integração com Keycloak. | [`PedidoServiceImpl`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/PedidoServiceImpl.java), [`PagamentoServiceImpl`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/PagamentoServiceImpl.java), [`KeycloakAdminService`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/KeycloakAdminService.java) |
| [`resource/`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/resource) | Controladores Jakarta REST (`@Path`), divididos em Admin (`/admin/*`), Cliente logado (`/me/*`) e Público (`/cliente/*`). | [`RelogioResource`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/resource/RelogioResource.java), [`PedidoResource`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/resource/PedidoResource.java), [`MeResource`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/resource/MeResource.java) |
| [`exception/`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/exception) | Modelo [`ProblemDetails`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/exception/ProblemDetails.java) e `ExceptionMappers` para o padrão RFC 7807. | [`ConstraintViolationExceptionMapper`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/exception/mapper/ConstraintViolationExceptionMapper.java), [`NotFoundExceptionMapper`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/exception/mapper/NotFoundExceptionMapper.java) |
| [`util/`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/util) | Utilitários financeiros de arredondamento de moeda. | [`MoneyUtil`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/util/MoneyUtil.java) (`BigDecimal` com escala 2 e `HALF_UP`) |

---

## 🧩 2. Modelagem de Domínio e Estratégias JPA

### 2.1. Superclasse Base (`DefaultEntity`)
Todas as entidades estendem [`DefaultEntity`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/DefaultEntity.java), que provê:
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
    }

    class KitPeca {
        +BigDecimal custoProducao
    }

    class ItemKit {
        +int quantidade
    }

    class Tabuleiro {
        +String tamanho
        +BigDecimal custoProducao
    }

    class Relogio {
        <<abstract - JOINED>>
        +String modelo
        +String dimensoes
        +BigDecimal custoProducao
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
   - A classe abstrata [`Relogio`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/Relogio.java) gera a tabela base `relogio` e possui duas subclasses com tabelas próprias ligadas por chave primária/estrangeira:
     - [`RelogioDigital`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/RelogioDigital.java) (tabela `relogio_digital` + tabela de coleção `relogio_digital_modo_tempo`).
     - [`RelogioAnalogico`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/RelogioAnalogico.java) (tabela `relogio_analogico`).
   - Na camada REST, [`RelogioRequestDTO`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/DTO/RelogioRequestDTO.java) usa `@JsonTypeInfo` e `@JsonSubTypes` do Jackson com a propriedade discriminadora `"tipo"` (`"DIGITAL"` ou `"ANALOGICO"`), instanciando automaticamente [`RelogioDigitalRequestDTO`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/DTO/RelogioDigitalRequestDTO.java) ou [`RelogioAnalogicoRequestDTO`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/DTO/RelogioAnalogicoRequestDTO.java).

2. **Hierarquia de Pagamentos (`InheritanceType.SINGLE_TABLE`)**:
   - A classe abstrata [`Pagamento`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/Pagamento.java) armazena todas as modalidades na tabela `pagamento`:
     - [`PagamentoPix`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/PagamentoPix.java) (`chavePix`)
     - [`PagamentoBoleto`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/PagamentoBoleto.java) (`linhaDigitavel`, `dataVencimento`)
     - [`PagamentoCartaoCredito`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/PagamentoCartaoCredito.java) (`bandeira`, `parcelas`, `nomeTitular`, `ultimosDigitos`)
     - [`PagamentoCartaoDebito`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/PagamentoCartaoDebito.java) (`banco`, `nomeTitular`, `ultimosDigitos`)

3. **E-commerce: Usuário, Pedido, Endereço Snapshot e Cupom**:
   - [`Pedido`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/Pedido.java) embute um [`EnderecoPedido`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/EnderecoPedido.java) (`@Embedded`) como snapshot imutável do [`Endereco`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/Endereco.java) do usuário no momento da compra.

---

## ⚙️ 3. Principais Regras de Negócio nos Services

1. **Cálculo Automático do Custo de Produção do Jogo Completo ([`JogoXadrezMapper`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/mapper/JogoXadrezMapper.java))**:
   - Ao cadastrar ou atualizar um [`JogoXadrez`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/JogoXadrez.java), o `custoProducao` não é enviado pelo usuário; ele é calculado automaticamente somando:
     $$\text{custoProducao} = \text{kitPeca.custoProducao} + \text{tabuleiro.custoProducao} + (\text{relogio} \neq \text{null} ? \text{relogio.custoProducao} : 0)$$
   - Um `JogoXadrez` exige obrigatoriamente `kitPecaId` e `tabuleiroId`, sendo `relogioId` opcional.

2. **Exclusão Segura e Integridade Referencial ([`KitPecaServiceImpl`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/KitPecaServiceImpl.java), [`TabuleiroServiceImpl`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/TabuleiroServiceImpl.java), [`RelogioServiceImpl`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/RelogioServiceImpl.java))**:
   - Ao excluir um Kit de Peças, Tabuleiro ou Relógio que esteja associado a algum `JogoXadrez`, o serviço desvincula a referência (`setKitPeca(null)`, etc.) antes de remover a entidade para evitar erro de chave estrangeira.

3. **Ciclo de Vida de Pedidos e Cupons ([`PedidoServiceImpl`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/PedidoServiceImpl.java))**:
   - O usuário só pode fechar um pedido se `usuario.isCadastroCompleto()` for `true` (retorna HTTP `412 Precondition Failed` caso contrário).
   - O pedido inicia com status `AGUARDANDO_PAGAMENTO`.
   - O frete padrão é `R$ 20,00` (zerado caso o cupom seja do tipo `FRETEGRATIS`), as taxas são `5%` do subtotal, e o desconto é calculado conforme o [`TipoCupomDesconto`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/model/TipoCupomDesconto.java) (`FIXO`, `PERCENTUAL`, `FRETEGRATIS`).
   - Validações de cupom: verifica se está ativo, dentro da `dataValidade`, se `usosRealizados < usoMaximo` e se é de uso único `porUsuario`.

4. **Processamento e Simulação de Pagamentos ([`PagamentoServiceImpl`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/PagamentoServiceImpl.java))**:
   - Cartões de crédito e débito têm o número mascarado (apenas os últimos 4 dígitos são persistidos; o CVV nunca é salvo).
   - **Simular Confirmação**: muda o pagamento para `AUTORIZADO`, preenche `dataConfirmacao`, muda o pedido para `PAGO` e incrementa `usosRealizados` do cupom.
   - **Simular Recusa**: muda o pagamento para `RECUSADO` e mantém o pedido em `AGUARDANDO_PAGAMENTO`.
   - **Simular Estorno**: muda tanto o pagamento quanto o pedido para `ESTORNADO`.

5. **Sincronização com Keycloak ([`KeycloakAdminService`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/service/KeycloakAdminService.java) e [`UsuarioResource`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/resource/UsuarioResource.java))**:
   - Permite listar usuários do Keycloak sincronizando-os com a tabela local `usuario`, além de promover (`POST /admin/usuarios/{id}/promover`) ou remover (`POST /admin/usuarios/{id}/remover`) a role `ADMIN` diretamente no servidor Keycloak.

---

## 🚨 4. Padronização de Erros (RFC 7807 Problem Details)

Todas as respostas de erro seguem a especificação **RFC 7807** (`Content-Type: application/problem+json`), implementada na classe [`ProblemDetails`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/exception/ProblemDetails.java):

| Mapper | Exceção Capturada | Status HTTP | Comportamento |
| :--- | :--- | :---: | :--- |
| [`ConstraintViolationExceptionMapper`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/exception/mapper/ConstraintViolationExceptionMapper.java) | `ConstraintViolationException` | `422 Unprocessable Entity` | Extrai cada violação do Bean Validation em uma lista de [`FieldError`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/exception/FieldError.java) (`field`, `message`). |
| [`BadRequestExceptionMapper`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/exception/mapper/BadRequestExceptionMapper.java) | `BadRequestException` | `400 Bad Request` | Retorna `title: "Bad Request"` e a mensagem de negócio em `detail`. |
| [`NotFoundExceptionMapper`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/main/java/br/unitins/tp1/xadrez/e/comerce/exception/mapper/NotFoundExceptionMapper.java) | `NotFoundException` | `404 Not Found` | Retorna `title: "Not Found"` e a mensagem em `detail`. |

---

## 🧪 5. Testes Automatizados no Backend

Localizados em [`src/test/java/br/unitins/tp1/xadrez/e/comerce/`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/test/java/br/unitins/tp1/xadrez/e/comerce):
- Utilizam `@QuarkusTest`, **RestAssured**, `@TestSecurity` (`quarkus-test-security`) e banco em memória **H2** configurado em [`src/test/resources/application.properties`](file:///home/leon/Unitins/lab-topicos/topicos02-xadrez-corecao-cruds-administrativos/xadrez_e_comerce-main_backend/src/test/resources/application.properties).
- Para executar a suíte de testes do backend:
  ```bash
  cd xadrez_e_comerce-main_backend
  ./mvnw test
  ```
