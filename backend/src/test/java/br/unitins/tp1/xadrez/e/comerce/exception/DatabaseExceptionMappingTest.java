package br.unitins.tp1.xadrez.e.comerce.exception;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.notNullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.UUID;

import org.eclipse.microprofile.jwt.JsonWebToken;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.repository.CarrinhoStore;
import br.unitins.tp1.xadrez.e.comerce.repository.JogoXadrezRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.UsuarioRepository;
import br.unitins.tp1.xadrez.e.comerce.service.KeycloakAdminService;
import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import io.restassured.http.ContentType;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import jakarta.persistence.OptimisticLockException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;

@QuarkusTest
class DatabaseExceptionMappingTest {

    @Inject
    UsuarioRepository usuarioRepository;

    @Inject
    PedidoRepository pedidoRepository;

    @Inject
    JogoXadrezRepository jogoXadrezRepository;

    @Inject
    EntityManager entityManager;

    @InjectMock
    KeycloakAdminService keycloakAdminService;

    @InjectMock
    CarrinhoStore carrinhoStore;

    @InjectMock
    JsonWebToken jwt;

    @BeforeEach
    void setUp() {
        reset(keycloakAdminService, carrinhoStore, jwt);
    }

    @Test
    @TestSecurity(user = "admin", roles = { "ADMIN" })
    void shouldReturn409WithFieldErrorWhenCreatingDuplicateCupomCodigoInRealDb() {
        String codigo = "UNIQ_" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        String payload = """
                {
                  "codigo": "%s",
                  "tipo": "FIXO",
                  "dataValidade": "2027-12-31",
                  "ativo": true,
                  "usoMaximo": 10,
                  "porUsuario": false,
                  "valor": 15.0
                }
                """.formatted(codigo);

        given()
                .contentType(ContentType.JSON)
                .body(payload)
                .when()
                .post("/admin/cupom")
                .then()
                .statusCode(201);

        given()
                .contentType(ContentType.JSON)
                .body(payload)
                .when()
                .post("/admin/cupom")
                .then()
                .statusCode(409)
                .contentType(ProblemDetails.MEDIA_TYPE)
                .body("status", is(409))
                .body("code", is(ProblemType.DB_UNIQUE_VIOLATION.getCode()))
                .body("detail", is("Já existe um cupom cadastrado com este código."))
                .body("errorId", notNullValue())
                .body("errors[0].field", is("codigo"));
    }

    @Test
    @TestSecurity(user = "admin", roles = { "ADMIN" })
    void shouldReturn422WhenCupomTipoIsMissing() {
        given()
                .contentType(ContentType.JSON)
                .body("{\"codigo\":\"CUPOM_SEM_TIPO\",\"ativo\":true}")
                .when()
                .post("/admin/cupom")
                .then()
                .statusCode(422)
                .contentType(ProblemDetails.MEDIA_TYPE)
                .body("code", is(ProblemType.VALIDATION_ERROR.getCode()))
                .body("errors[0].field", is("tipo"));
    }

    @Test
    @TestSecurity(user = "admin", roles = { "ADMIN" })
    void shouldReturn409AndNotCallKeycloakWhenDeletingUsuarioWithLinkedPedido() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String kcId = "kc-fk-" + suffix;

        Long usuarioId = QuarkusTransaction.requiringNew().call(() -> {
            Usuario u = new Usuario();
            u.setEmail("fk-" + suffix + "@mail.com");
            u.setKeycloakId(kcId);
            u.setNome("Usuario FK");
            usuarioRepository.persist(u);

            Pedido p = new Pedido();
            p.setUsuario(u);
            p.setStatus(PedidoStatus.AGUARDANDO_PAGAMENTO);
            p.setSubtotal(BigDecimal.TEN);
            p.setDesconto(BigDecimal.ZERO);
            p.setFrete(BigDecimal.ZERO);
            p.setTaxas(BigDecimal.ZERO);
            p.setValorTotal(BigDecimal.TEN);
            pedidoRepository.persist(p);

            usuarioRepository.flush();
            return u.getId();
        });

        given()
                .when()
                .delete("/admin/usuarios/" + usuarioId)
                .then()
                .statusCode(409)
                .contentType(ProblemDetails.MEDIA_TYPE)
                .body("status", is(409))
                .body("code", is(ProblemType.DB_FOREIGN_KEY_VIOLATION.getCode()))
                .body("detail", containsString("pedidos vinculados"))
                .body("errorId", notNullValue());

        verify(keycloakAdminService, never()).deletarUsuario(kcId);
    }

    @Test
    @TestSecurity(user = "cliente-dup", roles = { "CLIENTE" })
    void shouldReturn409AndNotCallKeycloakWhenUpdatingProfileWithDuplicateCpf() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String sharedCpf = "999" + suffix.replaceAll("[^0-9]", "1").substring(0, Math.min(8, suffix.length()));
        if (sharedCpf.length() < 11) {
            sharedCpf = (sharedCpf + "00000000000").substring(0, 11);
        }
        String kcB = "kc-cpf-b-" + suffix;
        String emailB = "cpf-b-" + suffix + "@mail.com";

        final String cpfFinal = sharedCpf;
        QuarkusTransaction.requiringNew().run(() -> {
            Usuario userA = new Usuario();
            userA.setEmail("cpf-a-" + suffix + "@mail.com");
            userA.setKeycloakId("kc-cpf-a-" + suffix);
            userA.setNome("Usuario A");
            userA.setCpf(cpfFinal);
            usuarioRepository.persist(userA);

            Usuario userB = new Usuario();
            userB.setEmail(emailB);
            userB.setKeycloakId(kcB);
            userB.setNome("Usuario B");
            usuarioRepository.persist(userB);
            usuarioRepository.flush();
        });

        when(jwt.getSubject()).thenReturn(kcB);
        when(jwt.getClaim("email")).thenReturn(emailB);
        when(jwt.getClaim("nome")).thenReturn("Usuario B");

        given()
                .contentType(ContentType.JSON)
                .body("""
                        {
                          "nome": "Usuario B Editado",
                          "cpf": "%s",
                          "telefone": "62999990000"
                        }
                        """.formatted(cpfFinal))
                .when()
                .put("/me/perfil")
                .then()
                .statusCode(409)
                .contentType(ProblemDetails.MEDIA_TYPE)
                .body("status", is(409))
                .body("code", is(ProblemType.DB_UNIQUE_VIOLATION.getCode()))
                .body("detail", is("Este CPF já está vinculado a outra conta."))
                .body("errors[0].field", is("cpf"));

        verify(keycloakAdminService, never()).atualizarNomeUsuario(anyString(), anyString());
    }

    @Test
    void shouldDetectOptimisticLockConflictOnJogoXadrezVersion() {
        Long jogoId = QuarkusTransaction.requiringNew().call(() -> {
            JogoXadrez jogo = new JogoXadrez();
            jogo.setNome("Jogo Concorrencia " + UUID.randomUUID().toString().substring(0, 6));
            jogo.setPreco(100.0);
            jogo.setEstoqueDisponivel(5);
            jogoXadrezRepository.persist(jogo);
            jogoXadrezRepository.flush();
            return jogo.getId();
        });

        // Lê snapshot v0 desanexado
        JogoXadrez staleSnapshot = QuarkusTransaction.requiringNew().call(() -> {
            JogoXadrez loaded = jogoXadrezRepository.findById(jogoId);
            entityManager.detach(loaded);
            return loaded;
        });

        // Transação concorrente atualiza o estoque (incrementa version para 1)
        QuarkusTransaction.requiringNew().run(() -> {
            JogoXadrez current = jogoXadrezRepository.findById(jogoId);
            current.setEstoqueDisponivel(4);
            jogoXadrezRepository.flush();
        });

        // Tentativa de merge com snapshot desatualizado deve disparar OptimisticLockException
        staleSnapshot.setEstoqueDisponivel(3);
        assertThrows(OptimisticLockException.class, () -> QuarkusTransaction.requiringNew().run(() -> {
            entityManager.merge(staleSnapshot);
            entityManager.flush();
        }));

        // Garante que o valor persistido pela primeira transação foi preservado
        Integer estoqueFinal = QuarkusTransaction.requiringNew().call(() -> jogoXadrezRepository.findById(jogoId).getEstoqueDisponivel());
        assertEquals(4, estoqueFinal);
    }

    @Test
    @TestSecurity(user = "cliente-redis", roles = { "CLIENTE" })
    void shouldReturn503WithProblemDetailsAndRetryAfterWhenCarrinhoStoreIsUnavailable() {
        when(jwt.getSubject()).thenReturn("kc-redis-test");
        when(carrinhoStore.findAll(anyString())).thenThrow(new WebApplicationException(
                "Serviço de carrinho temporariamente indisponível. Tente novamente em instantes.",
                Response.Status.SERVICE_UNAVAILABLE));

        given()
                .when()
                .get("/me/carrinho")
                .then()
                .statusCode(503)
                .contentType(ProblemDetails.MEDIA_TYPE)
                .header("Retry-After", is("5"))
                .body("status", is(503))
                .body("code", is(ProblemType.SERVICE_UNAVAILABLE.getCode()))
                .body("detail", containsString("Serviço de carrinho temporariamente indisponível"))
                .body("errorId", notNullValue());
    }

    @Test
    @TestSecurity(user = "cliente-err", roles = { "CLIENTE" })
    void shouldSanitizeUnexpected500WithoutLeakingInternalDetails() {
        when(jwt.getSubject()).thenReturn("kc-err-500");
        when(carrinhoStore.findAll(anyString())).thenThrow(
                new RuntimeException("SELECT * FROM usuario WHERE secret = 'leaked_token_123'"));

        given()
                .when()
                .get("/me/carrinho")
                .then()
                .statusCode(500)
                .contentType(ProblemDetails.MEDIA_TYPE)
                .body("status", is(500))
                .body("code", is(ProblemType.INTERNAL_ERROR.getCode()))
                .body("errorId", notNullValue())
                .body("detail", not(containsString("SELECT")))
                .body("detail", not(containsString("leaked_token_123")));
    }

    @Test
    void shouldPreserveSecurity401ForAnonymousAccessToAdminEndpoint() {
        given()
                .when()
                .get("/admin/cupom")
                .then()
                .statusCode(401);
    }

    @Test
    @TestSecurity(user = "cliente-only", roles = { "CLIENTE" })
    void shouldPreserveSecurity403ForInsufficientRoleOnAdminEndpoint() {
        given()
                .when()
                .get("/admin/cupom")
                .then()
                .statusCode(403);
    }
}
