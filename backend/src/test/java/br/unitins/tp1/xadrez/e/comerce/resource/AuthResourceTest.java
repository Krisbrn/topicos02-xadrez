package br.unitins.tp1.xadrez.e.comerce.resource;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.endsWith;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.nullValue;

import org.junit.jupiter.api.Test;

import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;

@QuarkusTest
class AuthResourceTest {

    @Test
    void shouldReturnUnauthenticatedSessionForAnonymousUser() {
        given()
                .when()
                .get("/auth/me")
                .then()
                .statusCode(200)
                .body("authenticated", is(false))
                .body("user", nullValue());
    }

    @Test
    @TestSecurity(user = "admin@xadrez.com", roles = { "ADMIN", "CLIENTE" })
    void shouldReturnAuthenticatedAdminSession() {
        given()
                .when()
                .get("/auth/me")
                .then()
                .statusCode(200)
                .body("authenticated", is(true))
                .body("user.username", is("admin@xadrez.com"))
                .body("user.roles", containsInAnyOrder("ADMIN", "CLIENTE"));
    }

    @Test
    @TestSecurity(user = "admin@xadrez.com", roles = { "ADMIN" })
    void shouldRedirectAdminToAdminPedidosAfterLogin() {
        given()
                .redirects().follow(false)
                .when()
                .get("/auth/login")
                .then()
                .statusCode(303)
                .header("Location", endsWith("/admin/pedidos"));
    }

    @Test
    @TestSecurity(user = "cliente@xadrez.com", roles = { "CLIENTE" })
    void shouldRedirectClienteToEmObrasAfterLogin() {
        given()
                .redirects().follow(false)
                .when()
                .get("/auth/login")
                .then()
                .statusCode(303)
                .header("Location", endsWith("/em-obras"));
    }
}
