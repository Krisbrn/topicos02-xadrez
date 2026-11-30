package br.unitins.tp1.xadrez.e.comerce.resource;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.notNullValue;

import org.junit.jupiter.api.Test;

import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import io.restassured.http.ContentType;

@QuarkusTest
class TemaResourceTest {

    @Test
    void shouldListPublicTemasAndVitrineJogosWithPersonagens() {
        given()
                .when()
                .get("/cliente/tema")
                .then()
                .statusCode(200)
                .body("slug", hasItem("marvel-vs-dc"))
                .body("slug", hasItem("dc-batfamilia"));

        given()
                .when()
                .get("/cliente/tema/marvel-vs-dc")
                .then()
                .statusCode(200)
                .body("nome", equalTo("Marvel vs DC"))
                .body("slug", equalTo("marvel-vs-dc"));

        given()
                .when()
                .get("/cliente/tema/marvel-vs-dc/jogos")
                .then()
                .statusCode(200)
                .body("size()", greaterThanOrEqualTo(2))
                .body("tabuleiro.nomeTematico", hasItem("Asgard"))
                .body("kitPeca.itens.flatten().peca.personagem", hasItem("Demolidor"))
                .body("kitPeca.itens.flatten().peca.personagem", hasItem("Homem de Ferro"))
                .body("kitPeca.itens.flatten().peca.personagem", hasItem("Robin"))
                .body("kitPeca.itens.flatten().peca.personagem", hasItem("Batman"))
                .body("kitPeca.itens.flatten().peca.personagem", hasItem("Alfred"));
    }

    @Test
    @TestSecurity(user = "cliente", roles = { "CLIENTE" })
    void shouldForbidClienteOnAdminTema() {
        given()
                .when()
                .get("/admin/tema")
                .then()
                .statusCode(403);
    }

    @Test
    @TestSecurity(user = "admin", roles = { "ADMIN" })
    void shouldCreateSoftDeleteAndRestoreTemaPreservingRecord() {
        Number createdId = given()
                .contentType(ContentType.JSON)
                .body("{\"nome\":\"Star Wars\",\"descricao\":\"Galáxia distante\",\"corDestaque\":\"#0f172a\",\"ativo\":true,\"ordemExibicao\":9}")
                .when()
                .post("/admin/tema")
                .then()
                .statusCode(201)
                .body("slug", equalTo("star-wars"))
                .body("acessivelFrontend", is(true))
                .extract()
                .path("id");

        long id = createdId.longValue();

        // Disponível na vitrine pública antes do soft delete
        given()
                .when()
                .get("/cliente/tema/star-wars")
                .then()
                .statusCode(200)
                .body("nome", equalTo("Star Wars"));

        // Soft delete via DELETE /admin/tema/{id}
        given()
                .when()
                .delete("/admin/tema/" + id)
                .then()
                .statusCode(204);

        // Inacessível no frontend público após soft delete
        given()
                .when()
                .get("/cliente/tema/star-wars")
                .then()
                .statusCode(404);

        given()
                .when()
                .get("/cliente/tema")
                .then()
                .statusCode(200)
                .body("slug", not(hasItem("star-wars")));

        // Ainda existe no banco e aparece no admin com ?incluirExcluidos=true
        given()
                .when()
                .get("/admin/tema?incluirExcluidos=true")
                .then()
                .statusCode(200)
                .body("find { it.id == " + id + " }.acessivelFrontend", is(false))
                .body("find { it.id == " + id + " }.dataExclusao", notNullValue());

        // Restauração reativa acesso pelo frontend
        given()
                .when()
                .patch("/admin/tema/" + id + "/restaurar")
                .then()
                .statusCode(200)
                .body("acessivelFrontend", is(true));

        given()
                .when()
                .get("/cliente/tema/star-wars")
                .then()
                .statusCode(200)
                .body("nome", equalTo("Star Wars"));

        // Limpa deixando soft-deleted ao final do teste
        given()
                .when()
                .delete("/admin/tema/" + id)
                .then()
                .statusCode(204);
    }
}
