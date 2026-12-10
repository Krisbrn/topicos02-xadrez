package br.unitins.tp1.xadrez.e.comerce.resource;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.endsWith;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.nullValue;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.service.KeycloakAdminService;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;

@QuarkusTest
class AuthResourceTest {

    @InjectMock
    KeycloakAdminService keycloakAdminService;

    @BeforeEach
    void setUp() {
        reset(keycloakAdminService);
    }

    @Test
    void shouldReturnGoogleProviderEnabledWhenKeycloakReportsEnabled() {
        when(keycloakAdminService.isIdentityProviderEnabled("google")).thenReturn(true);

        given()
                .when()
                .get("/auth/providers")
                .then()
                .statusCode(200)
                .body("googleEnabled", is(true));
    }

    @Test
    void shouldReturnGoogleProviderDisabledWhenKeycloakReportsDisabled() {
        when(keycloakAdminService.isIdentityProviderEnabled("google")).thenReturn(false);

        given()
                .when()
                .get("/auth/providers")
                .then()
                .statusCode(200)
                .body("googleEnabled", is(false));
    }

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
    void shouldRedirectClienteToHomeAfterLogin() {
        given()
                .redirects().follow(false)
                .when()
                .get("/auth/login")
                .then()
                .statusCode(303)
                .header("Location", endsWith("/"));
    }
}
