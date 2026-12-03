package br.unitins.tp1.xadrez.e.comerce.resource;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.is;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoAdminResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoElegibilidadeResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoPaginaResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoResumoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.DistribuicaoNotaDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.service.AvaliacaoService;
import br.unitins.tp1.xadrez.e.comerce.service.StorageObject;
import br.unitins.tp1.xadrez.e.comerce.service.UsuarioService;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;

@QuarkusTest
class AvaliacaoResourceTest {

    @InjectMock
    AvaliacaoService avaliacaoService;

    @InjectMock
    UsuarioService usuarioService;

    @BeforeEach
    void setUp() {
        reset(avaliacaoService, usuarioService);
    }

    @Test
    void shouldReturnPublicResumo() {
        AvaliacaoResumoResponseDTO resumo = new AvaliacaoResumoResponseDTO(
                1L,
                4.5,
                2L,
                1L,
                List.of(
                        new DistribuicaoNotaDTO(5, 1, 50.0),
                        new DistribuicaoNotaDTO(4, 1, 50.0),
                        new DistribuicaoNotaDTO(3, 0, 0.0),
                        new DistribuicaoNotaDTO(2, 0, 0.0),
                        new DistribuicaoNotaDTO(1, 0, 0.0)));
        when(avaliacaoService.obterResumo(1L)).thenReturn(resumo);

        given()
                .when()
                .get("/cliente/jogo-xadrez/1/avaliacoes/resumo")
                .then()
                .statusCode(200)
                .body("mediaEstrelas", is(4.5f))
                .body("totalAvaliacoes", equalTo(2))
                .body("distribuicao.size()", is(5));
    }

    @Test
    void shouldReturnPublicReviewImageWithSecurityHeaders() {
        byte[] png = new byte[] { (byte) 0x89, 0x50, 0x4E, 0x47 };
        when(avaliacaoService.downloadImagem(15L)).thenReturn(new StorageObject(png, "image/png", "etag-av-15"));

        given()
                .when()
                .get("/cliente/avaliacoes/imagens/15")
                .then()
                .statusCode(200)
                .contentType("image/png")
                .header("X-Content-Type-Options", "nosniff")
                .header("ETag", "\"etag-av-15\"");
    }

    @Test
    @TestSecurity(user = "cliente1", roles = { "CLIENTE" })
    void shouldCheckEligibilityForAuthenticatedClient() {
        Usuario u = new Usuario();
        u.setId(5L);
        when(usuarioService.obterOuCriarUsuarioLocal()).thenReturn(u);
        when(avaliacaoService.verificarElegibilidade(5L, 1L)).thenReturn(
                new AvaliacaoElegibilidadeResponseDTO(1L, true, false, "Compra verificada!", 12L, null));

        given()
                .when()
                .get("/me/avaliacoes/elegibilidade/1")
                .then()
                .statusCode(200)
                .body("podeAvaliar", is(true))
                .body("pedidoElegivelId", equalTo(12));
    }

    @Test
    @TestSecurity(user = "cliente1", roles = { "CLIENTE" })
    void shouldCreateReviewViaMultipart() {
        Usuario u = new Usuario();
        u.setId(5L);
        when(usuarioService.obterOuCriarUsuarioLocal()).thenReturn(u);

        AvaliacaoResponseDTO dto = new AvaliacaoResponseDTO(
                100L, 1L, "Jogo Staunton", 12L, "Samuel S.", 5,
                "Excelente", "Muito bonito", true, List.of(),
                LocalDateTime.now(), LocalDateTime.now());
        when(avaliacaoService.criar(eq(5L), any(), any())).thenReturn(dto);

        given()
                .multiPart("jogoId", "1")
                .multiPart("nota", "5")
                .multiPart("titulo", "Excelente")
                .multiPart("comentario", "Muito bonito")
                .when()
                .post("/me/avaliacoes")
                .then()
                .statusCode(201)
                .body("id", equalTo(100))
                .body("compraVerificada", is(true));
    }

    @Test
    @TestSecurity(user = "admin", roles = { "ADMIN" })
    void shouldBlockAdminFromCreatingClientReview() {
        given()
                .multiPart("jogoId", "1")
                .multiPart("nota", "5")
                .when()
                .post("/me/avaliacoes")
                .then()
                .statusCode(403);
    }

    @Test
    @TestSecurity(user = "admin", roles = { "ADMIN" })
    void shouldListAndModerateReviewsAsAdmin() {
        AvaliacaoAdminResponseDTO item = new AvaliacaoAdminResponseDTO(
                100L, 1L, "Jogo Staunton", 12L, 5L, "Samuel Silva", "s@mail.com",
                5, "Ótimo", "Bom", true, true, List.of(), LocalDateTime.now(), null);
        when(avaliacaoService.listarAdmin(null, null, null, 0, 20))
                .thenReturn(new AvaliacaoPaginaResponseDTO<>(List.of(item), 1, 0, 20, 1));

        given()
                .when()
                .get("/admin/avaliacoes")
                .then()
                .statusCode(200)
                .body("totalElements", equalTo(1))
                .body("items[0].id", equalTo(100));

        given()
                .when()
                .delete("/admin/avaliacoes/100")
                .then()
                .statusCode(204);

        verify(avaliacaoService).moderarAdmin(100L);
    }
}
