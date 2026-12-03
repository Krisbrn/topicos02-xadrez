package br.unitins.tp1.xadrez.e.comerce.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.mock;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoItemRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.model.CupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.TipoCupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.repository.CupomDescontoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.JogoXadrezRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoItemRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.UsuarioRepository;
import io.quarkus.hibernate.orm.panache.PanacheQuery;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.WebApplicationException;

@QuarkusTest
class PedidoServiceImplTest {

    @Inject
    PedidoService pedidoService;

    @InjectMock
    PedidoRepository pedidoRepository;

    @InjectMock
    PedidoItemRepository pedidoItemRepository;

    @InjectMock
    UsuarioRepository usuarioRepository;

    @InjectMock
    JogoXadrezRepository jogoXadrezRepository;

    @InjectMock
    CupomDescontoRepository cupomRepository;

    @Test
    void shouldRejectPedidoWhenCadastroIsIncomplete() {
        Usuario usuario = new Usuario();
        usuario.setId(1L);
        usuario.setEmail("cliente@mail.com");
        usuario.setKeycloakId("kc-cliente-1");
        usuario.setCadastroCompleto(false);

        when(usuarioRepository.findById(1L)).thenReturn(usuario);

        PedidoRequestDTO dto = new PedidoRequestDTO(
                1L,
            List.of(new PedidoItemRequestDTO(1L, 1)),
                null,
                null);

        WebApplicationException exception = assertThrows(WebApplicationException.class, () -> pedidoService.create(dto));

        assertEquals(412, exception.getResponse().getStatus());
    }

    @Test
    void shouldCreatePedidoWhenCadastroIsComplete() {
        Usuario usuario = new Usuario();
        usuario.setId(1L);
        usuario.setEmail("cliente@mail.com");
        usuario.setKeycloakId("kc-cliente-1");
        usuario.setCadastroCompleto(true);

        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        JogoXadrez jogoMock = new JogoXadrez();
        jogoMock.setId(1L);
        jogoMock.setNome("Jogo Teste");
        jogoMock.setPreco(10.0);
        jogoMock.setEstoqueDisponivel(10);
        when(jogoXadrezRepository.findById(1L)).thenReturn(jogoMock);

        PedidoRequestDTO dto = new PedidoRequestDTO(
                1L,
            List.of(new PedidoItemRequestDTO(1L, 2)),
                null,
                null);

        Pedido pedido = pedidoService.create(dto);

        assertEquals(1L, pedido.getUsuario().getId());
        assertEquals(PedidoStatus.AGUARDANDO_PAGAMENTO, pedido.getStatus());
        assertEquals(new BigDecimal("20.00"), pedido.getSubtotal());
        assertEquals(new BigDecimal("20.00"), pedido.getFrete());
        assertEquals(new BigDecimal("41.00"), pedido.getValorTotal());
        assertEquals(8, jogoMock.getEstoqueDisponivel());
    }

    @Test
    void shouldApplyFixedCouponDiscount() {
        Usuario usuario = buildUsuarioCompleto();
        JogoXadrez jogo = buildJogo(100.0);
        CupomDesconto cupom = buildCupom(TipoCupomDesconto.FIXO, BigDecimal.valueOf(25));
        cupom.setCodigo("CUPOM_FIXO");

        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        when(jogoXadrezRepository.findById(1L)).thenReturn(jogo);
        
        // Mocka o PanacheQuery para o find por código
        @SuppressWarnings("unchecked")
        PanacheQuery<CupomDesconto> query = mock(PanacheQuery.class);
        when(cupomRepository.find(anyString(), any(Object[].class))).thenReturn(query);
        when(query.firstResult()).thenReturn(cupom);

        PedidoRequestDTO dto = new PedidoRequestDTO(
                1L,
                List.of(new PedidoItemRequestDTO(1L, 1)),
                null,
                "CUPOM_FIXO");

        Pedido pedido = pedidoService.create(dto);

        assertEquals(new BigDecimal("100.00"), pedido.getSubtotal());
        assertEquals(new BigDecimal("25.00"), pedido.getDesconto());
        assertEquals(new BigDecimal("20.00"), pedido.getFrete());
        assertEquals(new BigDecimal("100.00"), pedido.getValorTotal());
    }

    @Test
    void shouldBlockCouponReuseForSameUserWhenPorUsuarioIsTrue() {
        Usuario usuario = buildUsuarioCompleto();
        JogoXadrez jogo = buildJogo(100.0);
        CupomDesconto cupom = buildCupom(TipoCupomDesconto.FIXO, BigDecimal.valueOf(25));
        cupom.setCodigo("CUPOM_POR_USUARIO");
        cupom.setPorUsuario(true);

        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        when(jogoXadrezRepository.findById(1L)).thenReturn(jogo);

        @SuppressWarnings("unchecked")
        PanacheQuery<CupomDesconto> query = mock(PanacheQuery.class);
        when(cupomRepository.find(anyString(), any(Object[].class))).thenReturn(query);
        when(query.firstResult()).thenReturn(cupom);
        when(pedidoRepository.countByUsuarioAndCupom(usuario, cupom)).thenReturn(1L);

        PedidoRequestDTO dto = new PedidoRequestDTO(
                1L,
                List.of(new PedidoItemRequestDTO(1L, 1)),
                null,
                "CUPOM_POR_USUARIO");

        BadRequestException exception = assertThrows(BadRequestException.class, () -> pedidoService.create(dto));
        assertEquals("Você já utilizou este cupom", exception.getMessage());
    }

    @Test
    void shouldAllowCouponUseForDifferentUserWhenPorUsuarioIsTrue() {
        Usuario outroUsuario = new Usuario();
        outroUsuario.setId(2L);
        outroUsuario.setEmail("outro@mail.com");
        outroUsuario.setKeycloakId("kc-cliente-2");
        outroUsuario.setCadastroCompleto(true);

        JogoXadrez jogo = buildJogo(100.0);
        CupomDesconto cupom = buildCupom(TipoCupomDesconto.FIXO, BigDecimal.valueOf(25));
        cupom.setCodigo("CUPOM_POR_USUARIO");
        cupom.setPorUsuario(true);

        when(usuarioRepository.findById(2L)).thenReturn(outroUsuario);
        when(jogoXadrezRepository.findById(1L)).thenReturn(jogo);

        @SuppressWarnings("unchecked")
        PanacheQuery<CupomDesconto> query = mock(PanacheQuery.class);
        when(cupomRepository.find(anyString(), any(Object[].class))).thenReturn(query);
        when(query.firstResult()).thenReturn(cupom);
        when(pedidoRepository.countByUsuarioAndCupom(outroUsuario, cupom)).thenReturn(0L);

        PedidoRequestDTO dto = new PedidoRequestDTO(
                2L,
                List.of(new PedidoItemRequestDTO(1L, 1)),
                null,
                "CUPOM_POR_USUARIO");

        Pedido pedido = pedidoService.create(dto);

        assertEquals(new BigDecimal("100.00"), pedido.getSubtotal());
        assertEquals(new BigDecimal("25.00"), pedido.getDesconto());
        assertEquals(new BigDecimal("20.00"), pedido.getFrete());
        assertEquals(new BigDecimal("100.00"), pedido.getValorTotal());
    }

    @Test
    void shouldApplyPercentualCouponDiscount() {
        Usuario usuario = buildUsuarioCompleto();
        JogoXadrez jogo = buildJogo(100.0);
        CupomDesconto cupom = buildCupom(TipoCupomDesconto.PERCENTUAL, BigDecimal.valueOf(10));
        cupom.setCodigo("CUPOM_PERCENT");

        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        when(jogoXadrezRepository.findById(1L)).thenReturn(jogo);
        
        // Mocka o PanacheQuery
        @SuppressWarnings("unchecked")
        PanacheQuery<CupomDesconto> query = mock(PanacheQuery.class);
        when(cupomRepository.find(anyString(), any(Object[].class))).thenReturn(query);
        when(query.firstResult()).thenReturn(cupom);

        PedidoRequestDTO dto = new PedidoRequestDTO(
                1L,
                List.of(new PedidoItemRequestDTO(1L, 2)),
                null,
                "CUPOM_PERCENT");

        Pedido pedido = pedidoService.create(dto);

        assertEquals(new BigDecimal("200.00"), pedido.getSubtotal());
        assertEquals(new BigDecimal("20.00"), pedido.getDesconto());
        assertEquals(new BigDecimal("20.00"), pedido.getFrete());
        assertEquals(new BigDecimal("210.00"), pedido.getValorTotal());
    }

    @Test
    void shouldApplyFreeShippingCoupon() {
        Usuario usuario = buildUsuarioCompleto();
        JogoXadrez jogo = buildJogo(100.0);
        CupomDesconto cupom = buildCupom(TipoCupomDesconto.FRETEGRATIS, BigDecimal.ZERO);
        cupom.setCodigo("CUPOM_FRETE");

        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        when(jogoXadrezRepository.findById(1L)).thenReturn(jogo);
        
        // Mocka o PanacheQuery
        @SuppressWarnings("unchecked")
        PanacheQuery<CupomDesconto> query = mock(PanacheQuery.class);
        when(cupomRepository.find(anyString(), any(Object[].class))).thenReturn(query);
        when(query.firstResult()).thenReturn(cupom);

        PedidoRequestDTO dto = new PedidoRequestDTO(
                1L,
                List.of(new PedidoItemRequestDTO(1L, 1)),
                null,
                "CUPOM_FRETE");

        Pedido pedido = pedidoService.create(dto);

        assertEquals(new BigDecimal("100.00"), pedido.getSubtotal());
        assertEquals(BigDecimal.ZERO.setScale(2), pedido.getDesconto());
        assertEquals(BigDecimal.ZERO.setScale(2), pedido.getFrete());
        assertEquals(new BigDecimal("105.00"), pedido.getValorTotal());
    }

    @Test
    void shouldRejectPedidoWhenStockIsInsufficient() {
        Usuario usuario = buildUsuarioCompleto();
        JogoXadrez jogo = buildJogo(100.0);
        jogo.setEstoqueDisponivel(1);

        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        when(jogoXadrezRepository.findById(1L)).thenReturn(jogo);

        PedidoRequestDTO dto = new PedidoRequestDTO(
                1L,
                List.of(new PedidoItemRequestDTO(1L, 2)),
                null,
                null);

        BadRequestException ex = assertThrows(BadRequestException.class, () -> pedidoService.create(dto));
        assertEquals("Estoque insuficiente para 'Jogo Teste' (disponível: 1)", ex.getMessage());
        assertEquals(1, jogo.getEstoqueDisponivel());
    }

    @Test
    void shouldRejectNonExistentCouponCode() {
        Usuario usuario = buildUsuarioCompleto();
        when(usuarioRepository.findById(1L)).thenReturn(usuario);

        @SuppressWarnings("unchecked")
        PanacheQuery<CupomDesconto> query = mock(PanacheQuery.class);
        when(cupomRepository.find(anyString(), any(Object[].class))).thenReturn(query);
        when(query.firstResult()).thenReturn(null);

        PedidoRequestDTO dto = new PedidoRequestDTO(
                1L,
                List.of(new PedidoItemRequestDTO(1L, 1)),
                null,
                "CUPOM_INVALIDO");

        BadRequestException ex = assertThrows(BadRequestException.class, () -> pedidoService.create(dto));
        assertEquals("Cupom de desconto não encontrado", ex.getMessage());
    }

    @Test
    void shouldRestoreStockWhenCancellingPendingPedido() {
        JogoXadrez jogo = buildJogo(100.0);
        jogo.setEstoqueDisponivel(5);

        br.unitins.tp1.xadrez.e.comerce.model.PedidoItem item = new br.unitins.tp1.xadrez.e.comerce.model.PedidoItem();
        item.setJogo(jogo);
        item.setQuantidade(3);

        Pedido pedido = new Pedido();
        pedido.setId(50L);
        pedido.setStatus(PedidoStatus.AGUARDANDO_PAGAMENTO);
        pedido.setItems(List.of(item));

        when(pedidoRepository.findByUsuarioAndId(1L, 50L)).thenReturn(pedido);

        Pedido cancelled = pedidoService.cancel(1L, 50L);

        assertEquals(PedidoStatus.CANCELADO, cancelled.getStatus());
        assertEquals(8, jogo.getEstoqueDisponivel());
    }

    @Test
    void shouldReserveCouponUsageOnCreateAndBlockSecondOrderWhenUsoMaximoReached() {
        Usuario usuario = buildUsuarioCompleto();
        JogoXadrez jogo = buildJogo(100.0);
        CupomDesconto cupom = buildCupom(TipoCupomDesconto.FIXO, BigDecimal.valueOf(10));
        cupom.setCodigo("UNICO10");
        cupom.setUsoMaximo(1);
        cupom.setUsosRealizados(0);

        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        when(jogoXadrezRepository.findById(1L)).thenReturn(jogo);

        @SuppressWarnings("unchecked")
        PanacheQuery<CupomDesconto> query = mock(PanacheQuery.class);
        when(cupomRepository.find(anyString(), any(Object[].class))).thenReturn(query);
        when(query.firstResult()).thenReturn(cupom);

        PedidoRequestDTO dto = new PedidoRequestDTO(
                1L,
                List.of(new PedidoItemRequestDTO(1L, 1)),
                null,
                "UNICO10");

        pedidoService.create(dto);
        assertEquals(1, cupom.getUsosRealizados());

        BadRequestException ex = assertThrows(BadRequestException.class, () -> pedidoService.create(dto));
        assertEquals("Cupom esgotado", ex.getMessage());
    }

    @Test
    void shouldRestoreCouponUsageWhenCancellingPendingPedido() {
        JogoXadrez jogo = buildJogo(100.0);
        jogo.setEstoqueDisponivel(5);

        CupomDesconto cupom = buildCupom(TipoCupomDesconto.FIXO, BigDecimal.valueOf(10));
        cupom.setUsoMaximo(1);
        cupom.setUsosRealizados(1);

        br.unitins.tp1.xadrez.e.comerce.model.PedidoItem item = new br.unitins.tp1.xadrez.e.comerce.model.PedidoItem();
        item.setJogo(jogo);
        item.setQuantidade(2);

        Pedido pedido = new Pedido();
        pedido.setId(51L);
        pedido.setStatus(PedidoStatus.AGUARDANDO_PAGAMENTO);
        pedido.setCupom(cupom);
        pedido.setItems(List.of(item));

        when(pedidoRepository.findByUsuarioAndId(1L, 51L)).thenReturn(pedido);

        Pedido cancelled = pedidoService.cancel(1L, 51L);

        assertEquals(PedidoStatus.CANCELADO, cancelled.getStatus());
        assertEquals(7, jogo.getEstoqueDisponivel());
        assertEquals(0, cupom.getUsosRealizados());
    }

    private Usuario buildUsuarioCompleto() {
        Usuario usuario = new Usuario();
        usuario.setId(1L);
        usuario.setEmail("cliente@mail.com");
        usuario.setKeycloakId("kc-cliente-1");
        usuario.setCadastroCompleto(true);
        return usuario;
    }

    private JogoXadrez buildJogo(double preco) {
        JogoXadrez jogo = new JogoXadrez();
        jogo.setId(1L);
        jogo.setNome("Jogo Teste");
        jogo.setPreco(preco);
        jogo.setEstoqueDisponivel(10);
        jogo.setCustoProducao(BigDecimal.valueOf(preco / 2));
        return jogo;
    }

    private CupomDesconto buildCupom(TipoCupomDesconto tipo, BigDecimal valor) {
        CupomDesconto cupom = new CupomDesconto();
        cupom.setId(1L);
        cupom.setCodigo("CUPOM-TESTE");
        cupom.setTipo(tipo);
        cupom.setAtivo(true);
        cupom.setValor(valor);
        cupom.setPorUsuario(false);
        cupom.setUsoMaximo(100);
        cupom.setUsosRealizados(0);
        return cupom;
    }
}
