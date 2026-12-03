package br.unitins.tp1.xadrez.e.comerce.resource;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.is;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.model.Cliente;
import br.unitins.tp1.xadrez.e.comerce.service.ClienteService;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;

@QuarkusTest
class ClienteResourceTest {

    @InjectMock
    ClienteService clienteService;

    @BeforeEach
    void setUp() {
        reset(clienteService);
    }

    @Test
    void shouldRejectAnonymousAccessToClientes() {
        given()
                .when()
                .get("/clientes")
                .then()
                .statusCode(401);
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = { "CLIENTE" })
    void shouldForbidClienteRoleAccessToClientes() {
        given()
                .when()
                .get("/clientes")
                .then()
                .statusCode(403);
    }

    @Test
    @TestSecurity(user = "admin@mail.com", roles = { "ADMIN" })
    void shouldAllowAdminAccessToClientes() {
        Cliente cliente = new Cliente();
        cliente.setId(1L);
        cliente.setNome("Cliente Teste");
        cliente.setEmail("cliente@teste.com");

        when(clienteService.findAll()).thenReturn(List.of(cliente));

        given()
                .when()
                .get("/clientes")
                .then()
                .statusCode(200)
                .body("size()", is(1))
                .body("[0].nome", is("Cliente Teste"));
    }
}
