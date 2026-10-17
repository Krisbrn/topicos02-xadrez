# ♟️ Gambito Store - E-commerce de Xadrez

Projeto Criado na Aula da Faculdade

Agora o main está sendo usado pro projeto e a branch aula é os codigo feitos em aula para apoio.

This project uses Quarkus, the Supersonic Subatomic Java Framework.

Antes de rodar a aplicação, inicie MailHog e Keycloak em Docker e crie um novo realm chamado xadrez-e-comerce e importe o `realm-export.json` no Keycloak.cole o secret da api backend-api nas proprietis do codigo
## 🛠️ Como Rodar a Infraestrutura (Docker)

Para que o e-commerce funcione corretamente, é necessário subir os serviços de autenticação (Keycloak) e o servidor de testes de e-mail (Mailhog). 

Certifique-se de ter o **Docker** instalado e rode os comandos abaixo no seu terminal:

### 1. Servidor de Autenticação (Keycloak)
Este comando sobe o Keycloak na porta `8180` (para não conflitar com a porta padrão do Quarkus), define o usuário/senha do administrador e ativa os recursos de gerenciamento de perfil que usamos no projeto.

```bash
docker run -d \
  --name keycloak \
  -p 8180:8080 \
  -e KEYCLOAK_ADMIN=admin \
  -e KEYCLOAK_ADMIN_PASSWORD=admin \
  quay.io/keycloak/keycloak:25.0.2 \
  start-dev 
docker run -d \
  --name mailhog \
  -p 1025:1025 \
  -p 8025:8025 \
  mailhog/mailhog
```


If you want to learn more about Quarkus, please visit its website: <https://quarkus.io/>.

## Running the application in dev mode

You can run your application in dev mode that enables live coding using:

```shell script
./mvnw quarkus:dev
```

> **_NOTE:_**  Quarkus now ships with a Dev UI, which is available in dev mode only at <http://localhost:8080/q/dev/>.

## Packaging and running the application

The application can be packaged using:

```shell script
./mvnw package
```

It produces the `quarkus-run.jar` file in the `target/quarkus-app/` directory.
Be aware that it’s not an _über-jar_ as the dependencies are copied into the `target/quarkus-app/lib/` directory.

The application is now runnable using `java -jar target/quarkus-app/quarkus-run.jar`.

If you want to build an _über-jar_, execute the following command:

```shell script
./mvnw package -Dquarkus.package.jar.type=uber-jar
```

The application, packaged as an _über-jar_, is now runnable using `java -jar target/*-runner.jar`.

## Creating a native executable

You can create a native executable using:

```shell script
./mvnw package -Dnative
```

Or, if you don't have GraalVM installed, you can run the native executable build in a container using:

```shell script
./mvnw package -Dnative -Dquarkus.native.container-build=true
```

You can then execute your native executable with: `./target/xadrez_e_comerce-1.0.0-SNAPSHOT-runner`

If you want to learn more about building native executables, please consult <https://quarkus.io/guides/maven-tooling>.

## Related Guides

- REST ([guide](https://quarkus.io/guides/rest)): A Jakarta REST implementation utilizing build time processing and Vert.x. This extension is not compatible with the quarkus-resteasy extension, or any of the extensions that depend on it.
- SmallRye OpenAPI ([guide](https://quarkus.io/guides/openapi-swaggerui)): Document your REST APIs with OpenAPI - comes with Swagger UI
- REST Jackson ([guide](https://quarkus.io/guides/rest#json-serialisation)): Jackson serialization support for Quarkus REST. This extension is not compatible with the quarkus-resteasy extension, or any of the extensions that depend on it
- Hibernate ORM with Panache ([guide](https://quarkus.io/guides/hibernate-orm-panache)): Simplify your persistence code for Hibernate ORM via the active record or the repository pattern
- JDBC Driver - PostgreSQL ([guide](https://quarkus.io/guides/datasource)): Connect to the PostgreSQL database via JDBC

## Provided Code

### Hibernate ORM

Create your first JPA entity

[Related guide section...](https://quarkus.io/guides/hibernate-orm)


[Related Hibernate with Panache section...](https://quarkus.io/guides/hibernate-orm-panache)


### REST

Easily start your REST Web Services

[Related guide section...](https://quarkus.io/guides/getting-started-reactive#reactive-jax-rs-resources)

## Atualizacoes do projeto

### Mapa atual dos resources

Todos os paths seguem kebab-case, com separação clara entre catálogo público, contexto do cliente autenticado (`/me`) e administração (`/admin`).

O login não é feito por endpoint REST da aplicação. A autenticação é delegada ao Keycloak, e o aplicativo consome o JWT para identificar o usuário logado.

#### Admin

Usar role `ADMIN`.

- `/admin/fabricante`
- `/admin/material`
- `/admin/peca`
- `/admin/kit-peca`
- `/admin/tabuleiro`
- `/admin/jogo-xadrez`
- `/admin/relogio`
- `/admin/usuarios`
- `/admin/cupom`
- `/admin/pedidos`
- `/admin/pagamentos/{id}`
- `/admin/utilizadores/{utilizadorId}/enderecos`
- `/admin/lista-desejos`

#### Cliente autenticado

Usar role `CLIENTE`.

- `/me`
- `/me/historico`
- `/me/pedidos`
- `/me/pedidos/{id}`
- `/me/pedidos/{id}/cancelar`
- `/me/pedidos/{idPedido}/pagamento`
- `/me/pagamentos`
- `/me/enderecos`
- `/me/enderecos/{id}`
 - `/me/lista-desejos`
 - `/me/lista-desejos/{jogoId}`
 - `/me/perfil`

#### Catálogo público

 - `/cliente/fabricante`
 - `/cliente/kit-peca`
 - `/cliente/jogo-xadrez`
 - `/cliente/tabuleiro`
 - `/cliente/relogio`
 - `/cliente/peca`
 - `/cliente/material`

#### Autenticação

Autenticação externa via Keycloak. Não existem endpoints `/auth/login` ou `/auth/register` dentro da API.



### Endpoints de consulta de enums

- `/cliente/cor`
- `/cliente/tipo-peca`
- `/cliente/mecanismo`
- `/cliente/modo-tempo`

### Informacoes de ambiente

- Banco em desenvolvimento: PostgreSQL configurado em `src/main/resources/application.properties`
- Banco em testes: H2 em memoria configurado em `src/test/resources/application.properties`

### Padrao de erros da API

- O projeto usa Problem Details for HTTP APIs com `application/problem+json`
- Validacao de Bean Validation retorna status `422`
- Recurso nao encontrado retorna status `404`
- Detalhes completos em `RFC7807.md`
