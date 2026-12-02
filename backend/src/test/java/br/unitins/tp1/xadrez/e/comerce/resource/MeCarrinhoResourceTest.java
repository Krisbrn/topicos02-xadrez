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
import br.unitins.tp1.xadrez.e.comerce.DTO.CheckoutPreviewResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CheckoutRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CheckoutResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.service.CarrinhoService;
import br.unitins.tp1.xadrez.e.comerce.service.CheckoutService;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import io.restassured.http.ContentType;

@QuarkusTest
class MeCarrinhoResourceTest {

    @InjectMock
    CarrinhoService carrinhoService;

    @InjectMock
    CheckoutService checkoutService;

    @BeforeEach
    void setUp() {
        reset(carrinhoService, checkoutService);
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

    @Test
    @TestSecurity(user = "cliente", roles = { "CLIENTE" })
    void shouldReturnCheckoutPreview() {
        CheckoutPreviewResponseDTO preview = new CheckoutPreviewResponseDTO(
                sampleCart(),
                new BigDecimal("899.80"),
                new BigDecimal("0.00"),
                new BigDecimal("20.00"),
                new BigDecimal("44.99"),
                new BigDecimal("964.79"),
                null,
                null,
                false,
                true,
                true);
        when(checkoutService.preview(null)).thenReturn(preview);

        given()
                .when()
                .get("/me/carrinho/checkout/preview")
                .then()
                .statusCode(200)
                .body("valorTotal", Matchers.comparesEqualTo(964.79f))
                .body("prontoParaFinalizar", is(true));
    }

    @Test
    @TestSecurity(user = "cliente", roles = { "CLIENTE" })
    void shouldFinalizeCheckoutWithPixAndReturn201() {
        PedidoResponseDTO pedido = new PedidoResponseDTO(
                99L, 1L, "cliente@xadrez.com", PedidoStatus.AGUARDANDO_PAGAMENTO, null,
                new BigDecimal("899.80"), new BigDecimal("0.00"), new BigDecimal("20.00"),
                new BigDecimal("44.99"), new BigDecimal("964.79"), null, List.of(), null);
        PagamentoResponseDTO pagamento = new PagamentoResponseDTO(
                5L, 99L, "PIX", PagamentoStatus.PENDENTE, "tx-1", new BigDecimal("964.79"),
                null, "pix-key-123", null, null, null, null, null, null, null, null);
        when(checkoutService.finalizarCheckout(any(CheckoutRequestDTO.class)))
                .thenReturn(new CheckoutResponseDTO(pedido, pagamento));

        given()
                .contentType(ContentType.JSON)
                .body("""
                        {
                          "enderecoId": 1,
                          "pagamento": { "tipo": "PIX" }
                        }
                        """)
                .when()
                .post("/me/carrinho/checkout")
                .then()
                .statusCode(201)
                .body("pedido.id", is(99))
                .body("pagamento.tipo", is("PIX"))
                .body("pagamento.chavePix", is("pix-key-123"));
    }

    @Test
    @TestSecurity(user = "cliente", roles = { "CLIENTE" })
    void shouldRejectCheckoutWithoutEnderecoWith422() {
        given()
                .contentType(ContentType.JSON)
                .body("""
                        {
                          "pagamento": { "tipo": "PIX" }
                        }
                        """)
                .when()
                .post("/me/carrinho/checkout")
                .then()
                .statusCode(422);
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
