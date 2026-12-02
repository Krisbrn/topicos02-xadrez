package br.unitins.tp1.xadrez.e.comerce.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.DTO.CarrinhoItemResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CarrinhoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CheckoutPreviewResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CheckoutRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CheckoutResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoPixDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.model.CupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoPix;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.TipoCupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import jakarta.inject.Inject;
import jakarta.ws.rs.BadRequestException;

@QuarkusTest
@TestSecurity(user = "cliente", roles = { "CLIENTE" })
class CheckoutServiceImplTest {

    @Inject
    CheckoutService checkoutService;

    @InjectMock
    CarrinhoService carrinhoService;

    @InjectMock
    UsuarioService usuarioService;

    @InjectMock
    PedidoService pedidoService;

    @InjectMock
    PagamentoService pagamentoService;

    @BeforeEach
    void setUp() {
        reset(carrinhoService, usuarioService, pedidoService, pagamentoService);
    }

    @Test
    void shouldCalculatePreviewWithoutCoupon() {
        Usuario usuario = buildUsuario(true);
        when(carrinhoService.obterMeuCarrinho()).thenReturn(sampleCart(false));
        when(usuarioService.obterOuCriarUsuarioLocal()).thenReturn(usuario);
        when(pedidoService.resolverEValidarCupom(null, usuario)).thenReturn(null);

        CheckoutPreviewResponseDTO preview = checkoutService.preview(null);

        assertEquals(new BigDecimal("200.00"), preview.subtotal());
        assertEquals(new BigDecimal("0.00"), preview.desconto());
        assertEquals(new BigDecimal("20.00"), preview.frete());
        assertEquals(new BigDecimal("10.00"), preview.taxas());
        assertEquals(new BigDecimal("230.00"), preview.valorTotal());
        assertFalse(preview.cupomAplicado());
        assertTrue(preview.prontoParaFinalizar());
    }

    @Test
    void shouldCalculatePreviewWithFreeShippingCoupon() {
        Usuario usuario = buildUsuario(true);
        CupomDesconto cupom = new CupomDesconto();
        cupom.setCodigo("CUPOM_FRETE");
        cupom.setTipo(TipoCupomDesconto.FRETEGRATIS);
        cupom.setValor(BigDecimal.ZERO);

        when(carrinhoService.obterMeuCarrinho()).thenReturn(sampleCart(false));
        when(usuarioService.obterOuCriarUsuarioLocal()).thenReturn(usuario);
        when(pedidoService.resolverEValidarCupom("CUPOM_FRETE", usuario)).thenReturn(cupom);

        CheckoutPreviewResponseDTO preview = checkoutService.preview("CUPOM_FRETE");

        assertEquals(new BigDecimal("0.00"), preview.frete());
        assertEquals(new BigDecimal("210.00"), preview.valorTotal());
        assertTrue(preview.cupomAplicado());
        assertEquals("CUPOM_FRETE", preview.cupomCodigo());
    }

    @Test
    void shouldCompleteCheckoutAndClearRedisCartOnlyAfterSuccess() {
        Usuario usuario = buildUsuario(true);
        Pedido pedido = buildPedido(42L, usuario);
        PagamentoPix pagamento = buildPagamentoPix(pedido);

        when(carrinhoService.obterMeuCarrinho()).thenReturn(sampleCart(false));
        when(usuarioService.obterOuCriarUsuarioLocal()).thenReturn(usuario);
        when(pedidoService.create(any(PedidoRequestDTO.class))).thenReturn(pedido);
        when(pagamentoService.processarPagamento(eq(42L), any())).thenReturn(pagamento);

        CheckoutResponseDTO response = checkoutService.finalizarCheckout(
                new CheckoutRequestDTO(10L, null, new PagamentoPixDTO()));

        assertNotNull(response.pedido());
        assertEquals(42L, response.pedido().id());
        assertNotNull(response.pagamento());
        assertEquals("PIX", response.pagamento().tipo());
        verify(carrinhoService).limparMeuCarrinho();
    }

    @Test
    void shouldKeepRedisCartIntactWhenPaymentProcessingFails() {
        Usuario usuario = buildUsuario(true);
        Pedido pedido = buildPedido(42L, usuario);

        when(carrinhoService.obterMeuCarrinho()).thenReturn(sampleCart(false));
        when(usuarioService.obterOuCriarUsuarioLocal()).thenReturn(usuario);
        when(pedidoService.create(any(PedidoRequestDTO.class))).thenReturn(pedido);
        when(pagamentoService.processarPagamento(eq(42L), any()))
                .thenThrow(new BadRequestException("Falha no pagamento"));

        assertThrows(BadRequestException.class,
                () -> checkoutService.finalizarCheckout(new CheckoutRequestDTO(10L, null, new PagamentoPixDTO())));

        verify(carrinhoService, never()).limparMeuCarrinho();
    }

    @Test
    void shouldRejectCheckoutWhenCartIsEmptyOrHasUnavailableItems() {
        CarrinhoResponseDTO empty = new CarrinhoResponseDTO(List.of(), 0, 0, new BigDecimal("0.00"), false, null);
        when(carrinhoService.obterMeuCarrinho()).thenReturn(empty);

        assertThrows(BadRequestException.class,
                () -> checkoutService.finalizarCheckout(new CheckoutRequestDTO(10L, null, new PagamentoPixDTO())));

        when(carrinhoService.obterMeuCarrinho()).thenReturn(sampleCart(true));
        assertThrows(BadRequestException.class,
                () -> checkoutService.finalizarCheckout(new CheckoutRequestDTO(10L, null, new PagamentoPixDTO())));

        verify(pedidoService, never()).create(any());
        verify(carrinhoService, never()).limparMeuCarrinho();
    }

    private Usuario buildUsuario(boolean completo) {
        Usuario u = new Usuario();
        u.setId(1L);
        u.setEmail("cliente@xadrez.com");
        u.setNome("Cliente Teste");
        u.setCadastroCompleto(completo);
        return u;
    }

    private CarrinhoResponseDTO sampleCart(boolean temIndisponiveis) {
        CarrinhoItemResponseDTO item = new CarrinhoItemResponseDTO(
                1L,
                "Jogo Teste",
                "Descrição",
                null,
                null,
                null,
                null,
                new BigDecimal("100.00"),
                2,
                new BigDecimal("200.00"),
                10,
                !temIndisponiveis,
                temIndisponiveis,
                Instant.now());
        return new CarrinhoResponseDTO(List.of(item), 1, 2, new BigDecimal("200.00"), temIndisponiveis, 2592000L);
    }

    private Pedido buildPedido(Long id, Usuario usuario) {
        Pedido p = new Pedido();
        p.setId(id);
        p.setUsuario(usuario);
        p.setStatus(PedidoStatus.AGUARDANDO_PAGAMENTO);
        p.setSubtotal(new BigDecimal("200.00"));
        p.setDesconto(new BigDecimal("0.00"));
        p.setFrete(new BigDecimal("20.00"));
        p.setTaxas(new BigDecimal("10.00"));
        p.setValorTotal(new BigDecimal("230.00"));
        p.setItems(List.of());
        return p;
    }

    private PagamentoPix buildPagamentoPix(Pedido pedido) {
        PagamentoPix pix = new PagamentoPix();
        pix.setId(7L);
        pix.setPedido(pedido);
        pix.setStatus(PagamentoStatus.PENDENTE);
        pix.setChavePix("pix-uuid-123");
        pix.setIdentificadorTransacao("tx-123");
        pix.setValor(pedido.getValorTotal());
        return pix;
    }
}
