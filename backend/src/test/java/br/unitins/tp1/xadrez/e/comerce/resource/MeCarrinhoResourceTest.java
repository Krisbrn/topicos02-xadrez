package br.unitins.tp1.xadrez.e.comerce.resource;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.is;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import org.hamcrest.Matchers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.DTO.CarrinhoItemRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CarrinhoItemResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CarrinhoItemUpdateDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CarrinhoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.service.CarrinhoService;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import io.restassured.http.ContentType;

@QuarkusTest
class MeCarrinhoResourceTest {

    @InjectMock
    CarrinhoService carrinhoService;

    @BeforeEach
    void setUp() {
        reset(carrinhoService);
    }

    @Test
    @TestSecurity(user = "cliente", roles = { "CLIENTE" })
    void shouldReturnMyCart() {
        when(carrinhoService.obterMeuCarrinho()).thenReturn(sampleCart());

        given()
                .when()
                .get("/me/carrinho")
                .then()
                .statusCode(200)
                .body("totalItensDistintos", is(1))
                .body("totalQuantidade", is(2))
                .body("subtotal", Matchers.comparesEqualTo(899.80f))
                .body("itens[0].jogoId", is(1))
                .body("itens[0].nome", is("Jogo Clássico Madeira"));
    }

    @Test
    @TestSecurity(user = "cliente", roles = { "CLIENTE" })
    void shouldAddItemToCart() {
        when(carrinhoService.adicionarItem(any(CarrinhoItemRequestDTO.class))).thenReturn(sampleCart());

        given()
                .contentType(ContentType.JSON)
                .body("""
                        { "jogoId": 1, "quantidade": 2 }
                        """)
                .when()
                .post("/me/carrinho/itens")
                .then()
                .statusCode(200)
                .body("totalQuantidade", is(2));
    }

    @Test
    @TestSecurity(user = "cliente", roles = { "CLIENTE" })
    void shouldRejectInvalidAddItemPayloadWith422() {
        given()
                .contentType(ContentType.JSON)
                .body("""
                        { "jogoId": 1, "quantidade": 0 }
                        """)
                .when()
                .post("/me/carrinho/itens")
                .then()
                .statusCode(422);
    }

    @Test
    @TestSecurity(user = "cliente", roles = { "CLIENTE" })
    void shouldUpdateItemQuantity() {
        when(carrinhoService.atualizarQuantidade(eq(1L), any(CarrinhoItemUpdateDTO.class))).thenReturn(sampleCart());

        given()
                .contentType(ContentType.JSON)
                .body("""
                        { "quantidade": 2 }
                        """)
                .when()
                .put("/me/carrinho/itens/1")
                .then()
                .statusCode(200)
                .body("itens[0].quantidade", is(2));
    }

    @Test
    @TestSecurity(user = "cliente", roles = { "CLIENTE" })
    void shouldRemoveSingleItem() {
        CarrinhoResponseDTO empty = new CarrinhoResponseDTO(List.of(), 0, 0, new BigDecimal("0.00"), false, null);
        when(carrinhoService.removerItem(1L)).thenReturn(empty);

        given()
                .when()
                .delete("/me/carrinho/itens/1")
                .then()
                .statusCode(200)
                .body("totalQuantidade", is(0));
    }

    @Test
    @TestSecurity(user = "cliente", roles = { "CLIENTE" })
    void shouldClearCart() {
        doNothing().when(carrinhoService).limparMeuCarrinho();

        given()
                .when()
                .delete("/me/carrinho")
                .then()
                .statusCode(204);
    }

    @Test
    void shouldReturn401WhenUnauthenticated() {
        given()
                .when()
                .get("/me/carrinho")
                .then()
                .statusCode(401);
    }

    private CarrinhoResponseDTO sampleCart() {
        CarrinhoItemResponseDTO item = new CarrinhoItemResponseDTO(
                1L,
                "Jogo Clássico Madeira",
                "Jogo completo",
                "/cliente/jogo-xadrez/1/imagem",
                "Clássico",
                "classico",
                "#1976d2",
                new BigDecimal("449.90"),
                2,
                new BigDecimal("899.80"),
                12,
                true,
                false,
                Instant.parse("2026-12-01T14:00:00Z"));
        return new CarrinhoResponseDTO(
                List.of(item),
                1,
                2,
                new BigDecimal("899.80"),
                false,
                2592000L);
    }
}
