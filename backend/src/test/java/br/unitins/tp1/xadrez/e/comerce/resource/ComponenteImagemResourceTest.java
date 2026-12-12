package br.unitins.tp1.xadrez.e.comerce.resource;

import br.unitins.tp1.xadrez.e.comerce.util.ImageUrlUtil;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.model.CorPeca;
import br.unitins.tp1.xadrez.e.comerce.model.Fabricante;
import br.unitins.tp1.xadrez.e.comerce.model.KitPeca;
import br.unitins.tp1.xadrez.e.comerce.model.Material;
import br.unitins.tp1.xadrez.e.comerce.model.Mecanismo;
import br.unitins.tp1.xadrez.e.comerce.model.Peca;
import br.unitins.tp1.xadrez.e.comerce.model.RelogioAnalogico;
import br.unitins.tp1.xadrez.e.comerce.model.Tabuleiro;
import br.unitins.tp1.xadrez.e.comerce.model.TipoPeca;
import br.unitins.tp1.xadrez.e.comerce.service.KitPecaService;
import br.unitins.tp1.xadrez.e.comerce.service.PecaService;
import br.unitins.tp1.xadrez.e.comerce.service.RelogioService;
import br.unitins.tp1.xadrez.e.comerce.service.StorageObject;
import br.unitins.tp1.xadrez.e.comerce.service.TabuleiroService;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;

@QuarkusTest
class ComponenteImagemResourceTest {

    @InjectMock
    TabuleiroService tabuleiroService;

    @InjectMock
    KitPecaService kitPecaService;

    @InjectMock
    PecaService pecaService;

    @InjectMock
    RelogioService relogioService;

    @BeforeEach
    void setUp() {
        reset(tabuleiroService, kitPecaService, pecaService, relogioService);
    }

    @Test
    @TestSecurity(user = "admin", roles = { "ADMIN" })
    void shouldUploadAndDeleteTabuleiroImagem() {
        Tabuleiro tabuleiro = new Tabuleiro();
        tabuleiro.setId(1L);
        tabuleiro.setTamanho("8x8");
        tabuleiro.setCustoProducao(BigDecimal.TEN);
        tabuleiro.setImageKey("products/tabuleiro/1/a.png");

        when(tabuleiroService.uploadImagem(eq(1L), any())).thenReturn(tabuleiro);
        doNothing().when(tabuleiroService).deleteImagem(1L);

        given()
                .multiPart("file", "tab.png", new byte[] { 1, 2 }, "image/png")
                .when()
                .patch("/admin/tabuleiro/1/imagem")
                .then()
                .statusCode(200)
                .body("imagemUrl", equalTo(ImageUrlUtil.versionedUrl(
                        "/cliente/tabuleiro/1/imagem",
                        "products/tabuleiro/1/a.png")));

        given()
                .when()
                .delete("/admin/tabuleiro/1/imagem")
                .then()
                .statusCode(204);

        verify(tabuleiroService).deleteImagem(1L);
    }

    @Test
    void shouldDownloadTabuleiroImagemPublicly() {
        when(tabuleiroService.downloadImagem(1L))
                .thenReturn(new StorageObject(new byte[] { 1, 2, 3 }, "image/webp", "etag-tab"));

        given()
                .when()
                .get("/cliente/tabuleiro/1/imagem")
                .then()
                .statusCode(200)
                .contentType("image/webp");
    }

    @Test
    @TestSecurity(user = "admin", roles = { "ADMIN" })
    void shouldUploadKitPecaImagem() {
        KitPeca kit = new KitPeca();
        kit.setId(2L);
        kit.setItens(List.of());
        kit.setCustoProducao(BigDecimal.TEN);
        kit.setImageKey("products/kit-peca/2/k.jpg");

        when(kitPecaService.uploadImagem(eq(2L), any())).thenReturn(kit);

        given()
                .multiPart("file", "kit.jpg", new byte[] { 1, 2 }, "image/jpeg")
                .when()
                .patch("/admin/kit-peca/2/imagem")
                .then()
                .statusCode(200)
                .body("imagemUrl", equalTo(ImageUrlUtil.versionedUrl(
                        "/cliente/kit-peca/2/imagem",
                        "products/kit-peca/2/k.jpg")));
    }

    @Test
    void shouldDownloadKitPecaImagemPublicly() {
        when(kitPecaService.downloadImagem(2L))
                .thenReturn(new StorageObject(new byte[] { 1, 2 }, "image/jpeg", "etag-kit"));

        given()
                .when()
                .get("/cliente/kit-peca/2/imagem")
                .then()
                .statusCode(200)
                .contentType("image/jpeg");
    }

    @Test
    @TestSecurity(user = "admin", roles = { "ADMIN" })
    void shouldUploadPecaImagem() {
        Peca peca = new Peca();
        peca.setId(3L);
        peca.setCor(CorPeca.BRANCO);
        peca.setTipo(TipoPeca.REI);
        peca.setMaterial(new Material());
        peca.setImageKey("products/peca/3/p.png");

        when(pecaService.uploadImagem(eq(3L), any())).thenReturn(peca);

        given()
                .multiPart("file", "peca.png", new byte[] { 1, 2 }, "image/png")
                .when()
                .patch("/admin/peca/3/imagem")
                .then()
                .statusCode(200)
                .body("imagemUrl", equalTo(ImageUrlUtil.versionedUrl(
                        "/cliente/peca/3/imagem",
                        "products/peca/3/p.png")));
    }

    @Test
    void shouldDownloadPecaImagemPublicly() {
        when(pecaService.downloadImagem(3L))
                .thenReturn(new StorageObject(new byte[] { 1, 2 }, "image/png", "etag-peca"));

        given()
                .when()
                .get("/cliente/peca/3/imagem")
                .then()
                .statusCode(200)
                .contentType("image/png");
    }

    @Test
    @TestSecurity(user = "admin", roles = { "ADMIN" })
    void shouldUploadRelogioImagem() {
        RelogioAnalogico relogio = new RelogioAnalogico();
        relogio.setId(4L);
        relogio.setModelo("Classic");
        relogio.setDimensoes("10x5x3");
        relogio.setCustoProducao(BigDecimal.TEN);
        relogio.setFabricante(new Fabricante());
        relogio.setMecanismo(Mecanismo.CORDA);
        relogio.setImageKey("products/relogio/4/r.webp");

        when(relogioService.uploadImagem(eq(4L), any())).thenReturn(relogio);

        given()
                .multiPart("file", "rel.webp", new byte[] { 1, 2 }, "image/webp")
                .when()
                .patch("/admin/relogio/4/imagem")
                .then()
                .statusCode(200)
                .body("imagemUrl", equalTo(ImageUrlUtil.versionedUrl(
                        "/cliente/relogio/4/imagem",
                        "products/relogio/4/r.webp")));
    }

    @Test
    void shouldDownloadRelogioImagemPublicly() {
        when(relogioService.downloadImagem(4L))
                .thenReturn(new StorageObject(new byte[] { 1, 2 }, "image/webp", "etag-rel"));

        given()
                .when()
                .get("/cliente/relogio/4/imagem")
                .then()
                .statusCode(200)
                .contentType("image/webp");
    }
}
