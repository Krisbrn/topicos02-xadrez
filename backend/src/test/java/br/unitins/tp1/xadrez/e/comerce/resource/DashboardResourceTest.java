package br.unitins.tp1.xadrez.e.comerce.resource;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;

import java.math.BigDecimal;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoItem;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.repository.JogoXadrezRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoItemRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.UsuarioRepository;
import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import jakarta.inject.Inject;

@QuarkusTest
class DashboardResourceTest {

    @Inject
    UsuarioRepository usuarioRepository;

    @Inject
    JogoXadrezRepository jogoRepository;

    @Inject
    PedidoRepository pedidoRepository;

    @Inject
    PedidoItemRepository pedidoItemRepository;

    @Test
    void shouldRejectAnonymousAccessToDashboard() {
        given()
                .when()
                .get("/admin/dashboard")
                .then()
                .statusCode(401);
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = { "CLIENTE" })
    void shouldForbidClienteAccessToDashboard() {
        given()
                .when()
                .get("/admin/dashboard")
                .then()
                .statusCode(403);
    }

    @Test
    @TestSecurity(user = "admin@mail.com", roles = { "ADMIN" })
    void shouldReturnDashboardMetricsForAdmin() {
        QuarkusTransaction.requiringNew().run(() -> {
            Usuario cliente = new Usuario();
            cliente.setEmail("dash." + UUID.randomUUID() + "@test.com");
            cliente.setNome("Cliente Dashboard");
            cliente.setCadastroCompleto(true);
            usuarioRepository.persist(cliente);

            JogoXadrez jogoBaixo = new JogoXadrez();
            jogoBaixo.setNome("Jogo Estoque Critico " + UUID.randomUUID().toString().substring(0, 6));
            jogoBaixo.setPreco(250.0);
            jogoBaixo.setCustoProducao(BigDecimal.valueOf(120.0));
            jogoBaixo.setEstoqueDisponivel(2);
            jogoRepository.persist(jogoBaixo);

            Pedido pedidoPago = new Pedido();
            pedidoPago.setUsuario(cliente);
            pedidoPago.setStatus(PedidoStatus.PAGO);
            pedidoPago.setSubtotal(BigDecimal.valueOf(500.00));
            pedidoPago.setDesconto(BigDecimal.ZERO);
            pedidoPago.setFrete(BigDecimal.valueOf(20.00));
            pedidoPago.setTaxas(BigDecimal.valueOf(25.00));
            pedidoPago.setValorTotal(BigDecimal.valueOf(545.00));
            pedidoRepository.persist(pedidoPago);

            PedidoItem item = new PedidoItem();
            item.setPedido(pedidoPago);
            item.setJogo(jogoBaixo);
            item.setQuantidade(2);
            item.setPrecoUnitario(BigDecimal.valueOf(250.00));
            pedidoItemRepository.persist(item);
        });

        given()
                .queryParam("dias", 7)
                .when()
                .get("/admin/dashboard")
                .then()
                .statusCode(200)
                .body("periodoDias", equalTo(7))
                .body("kpis", notNullValue())
                .body("kpis.receitaConfirmada", greaterThanOrEqualTo(545.0f))
                .body("kpis.pedidosProntosParaEnvio", greaterThanOrEqualTo(1))
                .body("kpis.jogosEstoqueBaixo", greaterThanOrEqualTo(1))
                .body("receitaPorDia.size()", is(7))
                .body("pedidosPorStatus.size()", is(PedidoStatus.values().length))
                .body("topJogosVendidos.size()", greaterThanOrEqualTo(1))
                .body("alertasEstoque.size()", greaterThanOrEqualTo(1))
                .body("pedidosRecentes.size()", greaterThanOrEqualTo(1));
    }
}
