package br.unitins.tp1.xadrez.e.comerce.resource;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.is;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.when;

import io.quarkus.hibernate.orm.panache.PanacheQuery;
import io.quarkus.panache.common.Page;
import io.quarkus.panache.common.Sort;
import io.restassured.http.ContentType;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.model.Pagamento;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoPix;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.service.PagamentoService;
import br.unitins.tp1.xadrez.e.comerce.service.UsuarioService;
import br.unitins.tp1.xadrez.e.comerce.repository.PagamentoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoRepository;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;

@QuarkusTest
@TestSecurity(user = "cliente@mail.com", roles = { "CLIENTE" })
class MePagamentoResourceTest {

    @InjectMock
    UsuarioService usuarioService;

    @InjectMock
    PagamentoService pagamentoService;

    @InjectMock
    PedidoRepository pedidoRepository;

    @InjectMock
    PagamentoRepository pagamentoRepository;

    @BeforeEach
    void setUp() {
        reset(usuarioService);
        reset(pagamentoService);
        reset(pedidoRepository);
        reset(pagamentoRepository);
    }

    @Test
    void shouldReturnMyPagamentoByPedido() {
        when(usuarioService.obterOuCriarUsuarioLocal()).thenReturn(buildUsuario(1L, "cliente@mail.com"));
        when(pagamentoService.findByPedidoId(1L)).thenReturn(buildPagamento(1L, 1L));
        when(pedidoRepository.findById(1L)).thenReturn(buildPagamento(1L, 1L).getPedido());

        given()
                .when()
                .get("/me/pedidos/1/pagamento")
                .then()
                .statusCode(200)
                .body("id", equalTo(1))
                .body("pedidoId", equalTo(1))
            .body("tipo", is("PIX"))
            .body("chavePix", is("pix@teste.com"));
    }

    @Test
    void shouldProcessPagamentoPix() {
        when(usuarioService.obterOuCriarUsuarioLocal()).thenReturn(buildUsuario(1L, "cliente@mail.com"));

        Usuario usuario = buildUsuario(1L, "cliente@mail.com");
        Pedido pedido = new Pedido();
        pedido.setId(1L);
        pedido.setUsuario(usuario);
        when(pedidoRepository.findById(1L)).thenReturn(pedido);

        Pagamento pagamento = buildPagamento(1L, 1L);
        when(pagamentoService.processarPagamento(anyLong(), any())).thenReturn(pagamento);

        given()
                .contentType(ContentType.JSON)
                .body("{\"tipo\":\"PIX\",\"chavePix\":\"pix@teste.com\"}")
                .when()
                .post("/me/pedidos/1/pagamento")
                .then()
                .statusCode(201)
                .body("id", equalTo(1))
                .body("tipo", is("PIX"))
                .body("chavePix", is("pix@teste.com"));
    }

    @Test
    @SuppressWarnings("unchecked")
    void shouldListMyPagamentosOnMePagamentosEndpoint() {
        when(usuarioService.obterOuCriarUsuarioLocal()).thenReturn(buildUsuario(1L, "cliente@mail.com"));

        PanacheQuery<Pagamento> query = mock(PanacheQuery.class);
        when(pagamentoRepository.find(anyString(), any(Sort.class), any(Object[].class))).thenReturn(query);
        when(query.page(any(Page.class))).thenReturn(query);
        when(query.list()).thenReturn(List.of(buildPagamento(1L, 1L)));
        when(pagamentoRepository.count(anyString(), any(Object[].class))).thenReturn(1L);

        given()
                .when()
                .get("/me/pagamentos?page=0&pageSize=10")
                .then()
                .statusCode(200)
                .header("X-Total-Count", "1")
                .header("X-Page", "0")
                .header("X-Page-Size", "10")
                .body("size()", is(1))
                .body("[0].id", equalTo(1))
                .body("[0].tipo", is("PIX"));
    }

    private Usuario buildUsuario(Long id, String keycloakId) {
        Usuario usuario = new Usuario();
        usuario.setId(id);
        usuario.setEmail("cliente" + id + "@mail.com");
        usuario.setKeycloakId(keycloakId);
        return usuario;
    }

    private Pagamento buildPagamento(Long id, Long pedidoId) {
        Usuario usuario = new Usuario();
        usuario.setId(1L);

        Pedido pedido = new Pedido();
        pedido.setId(pedidoId);
        pedido.setUsuario(usuario);

        PagamentoPix pagamento = new PagamentoPix();
        pagamento.setId(id);
        pagamento.setPedido(pedido);
        pagamento.setStatus(PagamentoStatus.PENDENTE);
        pagamento.setIdentificadorTransacao("TX123");
        pagamento.setValor(BigDecimal.valueOf(100.0));
        pagamento.setChavePix("pix@teste.com");
        pagamento.setDataCadastro(LocalDateTime.of(2026, 5, 8, 10, 0));
        return pagamento;
    }
}