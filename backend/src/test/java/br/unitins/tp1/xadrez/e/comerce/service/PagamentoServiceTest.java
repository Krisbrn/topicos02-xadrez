package br.unitins.tp1.xadrez.e.comerce.service;


import static org.junit.jupiter.api.Assertions.*;

import java.math.BigDecimal;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoPixDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoBoletoDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoCartaoCreditoDTO;
import br.unitins.tp1.xadrez.e.comerce.model.CupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.Pagamento;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoBoleto;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoCartaoCredito;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoPix;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoItem;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.TipoCupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.repository.CupomDescontoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.JogoXadrezRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PagamentoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoItemRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.UsuarioRepository;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.WebApplicationException;

@QuarkusTest
@DisplayName("Testes do PagamentoService - Ciclo de Vida de Pagamentos")
class PagamentoServiceTest {

    @Inject
    PagamentoService pagamentoService;

    @Inject
    PagamentoRepository pagamentoRepository;

    @Inject
    PedidoRepository pedidoRepository;

    @Inject
    UsuarioRepository usuarioRepository;

    @Inject
    CupomDescontoRepository cupomRepository;

    @Inject
    JogoXadrezRepository jogoRepository;

    @Inject
    PedidoItemRepository pedidoItemRepository;

    private Pedido pedidoTeste;
    private Usuario usuarioTeste;

    @BeforeEach
    @Transactional
    void setUp() {
        // Criar usuário de teste com email único
        String emailUnico = "usuario.pagamento." + UUID.randomUUID().toString() + "@test.com";
        usuarioTeste = new Usuario();
        usuarioTeste.setEmail(emailUnico);
        usuarioTeste.setNome("Usuário Teste Pagamento");
        usuarioTeste.setCadastroCompleto(true);
        usuarioRepository.persist(usuarioTeste);

        // Criar pedido em estado AGUARDANDO_PAGAMENTO
        pedidoTeste = new Pedido();
        pedidoTeste.setUsuario(usuarioTeste);
        pedidoTeste.setStatus(PedidoStatus.AGUARDANDO_PAGAMENTO);
        pedidoTeste.setSubtotal(BigDecimal.valueOf(100.00));
        pedidoTeste.setDesconto(BigDecimal.ZERO);
        pedidoTeste.setFrete(BigDecimal.ZERO);
        pedidoTeste.setTaxas(BigDecimal.ZERO);
        pedidoTeste.setValorTotal(BigDecimal.valueOf(100.00));
        pedidoRepository.persist(pedidoTeste);
    }

    @Test
    @DisplayName("Deve processar pagamento PIX e gerar chave fictícia")
    @Transactional
    void testProcessarPagamentoPix() {
        PagamentoPixDTO pixDto = new PagamentoPixDTO();

        Pagamento pagamento = pagamentoService.processarPagamento(pedidoTeste.getId(), pixDto);

        assertNotNull(pagamento);
        assertNotNull(pagamento.getId());
        assertTrue(pagamento instanceof PagamentoPix);
        assertEquals(PagamentoStatus.PENDENTE, pagamento.getStatus());
        assertNotNull(pagamento.getIdentificadorTransacao());
        assertEquals(0, pagamento.getValor().compareTo(pedidoTeste.getValorTotal()));
        
        PagamentoPix pixPagamento = (PagamentoPix) pagamento;
        assertNotNull(pixPagamento.getChavePix());
        assertTrue(pixPagamento.getChavePix().length() > 0);
    }

    @Test
    @DisplayName("Deve processar pagamento Boleto e gerar linha digitável")
    @Transactional
    void testProcessarPagamentoBoleto() {
        PagamentoBoletoDTO boletoDto = new PagamentoBoletoDTO();

        Pagamento pagamento = pagamentoService.processarPagamento(pedidoTeste.getId(), boletoDto);

        assertNotNull(pagamento);
        assertTrue(pagamento instanceof PagamentoBoleto);
        assertEquals(PagamentoStatus.PENDENTE, pagamento.getStatus());
        
        PagamentoBoleto boletoPagamento = (PagamentoBoleto) pagamento;
        assertNotNull(boletoPagamento.getLinhaDigitavel());
        assertEquals(47, boletoPagamento.getLinhaDigitavel().length());
        assertNotNull(boletoPagamento.getDataVencimento());
    }

    @Test
    @DisplayName("Deve processar pagamento Cartão Crédito e mascarar número")
    @Transactional
    void testProcessarPagamentoCartaoCredito() {
        PagamentoCartaoCreditoDTO cartaoDto = new PagamentoCartaoCreditoDTO();
        cartaoDto.setBandeira("VISA");
        cartaoDto.setParcelas(3);
        cartaoDto.setNomeTitular("João Silva");
        cartaoDto.setNumeroCartao("1234567890123456");
        cartaoDto.setCvv("123");

        Pagamento pagamento = pagamentoService.processarPagamento(pedidoTeste.getId(), cartaoDto);

        assertNotNull(pagamento);
        assertTrue(pagamento instanceof PagamentoCartaoCredito);
        
        PagamentoCartaoCredito cartaoPagamento = (PagamentoCartaoCredito) pagamento;
        assertEquals("VISA", cartaoPagamento.getBandeira());
        assertEquals(3, cartaoPagamento.getParcelas());
        assertEquals("João Silva", cartaoPagamento.getNomeTitular());
        // Valida mascaramento: apenas últimos 4 dígitos
        assertEquals("3456", cartaoPagamento.getUltimosDigitos());
    }

    @Test
    @DisplayName("Deve impedir pagamento duplicado para mesmo pedido")
    @Transactional
    void testNaoPermitePagamentoDuplicado() {
        PagamentoPixDTO pixDto = new PagamentoPixDTO();
        
        // Primeiro pagamento OK
        pagamentoService.processarPagamento(pedidoTeste.getId(), pixDto);

        // Segundo pagamento deve falhar
        assertThrows(WebApplicationException.class, () -> {
            pagamentoService.processarPagamento(pedidoTeste.getId(), pixDto);
        });
    }

    @Test
    @DisplayName("Deve simular confirmação: PENDENTE → AUTORIZADO, Pedido → PAGO")
    @Transactional
    void testSimularConfirmacao() {
        // Cria pagamento
        PagamentoPixDTO pixDto = new PagamentoPixDTO();
        Pagamento pagamento = pagamentoService.processarPagamento(pedidoTeste.getId(), pixDto);
        assertEquals(PagamentoStatus.PENDENTE, pagamento.getStatus());

        // Simula confirmação
        pagamentoService.simularConfirmacao(pedidoTeste.getId());

        // Valida transição
        Pagamento pagamentoAtualizado = pagamentoRepository.findByPedidoId(pedidoTeste.getId());
        assertEquals(PagamentoStatus.AUTORIZADO, pagamentoAtualizado.getStatus());
        assertNotNull(pagamentoAtualizado.getDataConfirmacao());

        Pedido pedidoAtualizado = pedidoRepository.findById(pedidoTeste.getId());
        assertEquals(PedidoStatus.PAGO, pedidoAtualizado.getStatus());
    }

    @Test
    @DisplayName("Deve simular recusa: PENDENTE → RECUSADO, Pedido permanece AGUARDANDO_PAGAMENTO")
    @Transactional
    void testSimularRecusa() {
        // Cria pagamento
        PagamentoPixDTO pixDto = new PagamentoPixDTO();
        pagamentoService.processarPagamento(pedidoTeste.getId(), pixDto);

        // Simula recusa
        pagamentoService.simularRecusa(pedidoTeste.getId());

        // Valida transição
        Pagamento pagamentoAtualizado = pagamentoRepository.findByPedidoId(pedidoTeste.getId());
        assertEquals(PagamentoStatus.RECUSADO, pagamentoAtualizado.getStatus());

        // Pedido permanece AGUARDANDO_PAGAMENTO para permitir nova tentativa
        Pedido pedidoAtualizado = pedidoRepository.findById(pedidoTeste.getId());
        assertEquals(PedidoStatus.AGUARDANDO_PAGAMENTO, pedidoAtualizado.getStatus());
    }

    @Test
    @DisplayName("Deve simular estorno: AUTORIZADO → ESTORNADO, Pedido → CANCELADO")
    @Transactional
    void testSimularEstorno() {
        // Cria e confirma pagamento
        PagamentoPixDTO pixDto = new PagamentoPixDTO();
        pagamentoService.processarPagamento(pedidoTeste.getId(), pixDto);
        pagamentoService.simularConfirmacao(pedidoTeste.getId());

        // Simula estorno
        pagamentoService.simularEstorno(pedidoTeste.getId());

        // Valida transição
        Pagamento pagamentoAtualizado = pagamentoRepository.findByPedidoId(pedidoTeste.getId());
        assertEquals(PagamentoStatus.ESTORNADO, pagamentoAtualizado.getStatus());

        Pedido pedidoAtualizado = pedidoRepository.findById(pedidoTeste.getId());
        assertEquals(PedidoStatus.ESTORNADO, pedidoAtualizado.getStatus());
    }

    @Test
    @DisplayName("Deve devolver estoque e liberar uso de cupom no estorno e impedir estorno duplicado")
    @Transactional
    void testSimularEstornoDevolveEstoqueECupomEImpedeDuplicacao() {
        JogoXadrez jogo = new JogoXadrez();
        jogo.setNome("Jogo Estorno " + UUID.randomUUID());
        jogo.setPreco(100.0);
        jogo.setCustoProducao(BigDecimal.valueOf(50.0));
        jogo.setEstoqueDisponivel(4);
        jogoRepository.persist(jogo);

        CupomDesconto cupom = new CupomDesconto();
        cupom.setCodigo("ESTORNO-" + UUID.randomUUID().toString().substring(0, 8));
        cupom.setTipo(TipoCupomDesconto.FIXO);
        cupom.setAtivo(true);
        cupom.setValor(BigDecimal.TEN);
        cupom.setUsoMaximo(1);
        cupom.setUsosRealizados(1);
        cupomRepository.persist(cupom);

        Pedido pedidoGerenciado = pedidoRepository.findById(pedidoTeste.getId());
        pedidoGerenciado.setCupom(cupom);
        PedidoItem item = new PedidoItem();
        item.setPedido(pedidoGerenciado);
        item.setJogo(jogo);
        item.setQuantidade(2);
        item.setPrecoUnitario(BigDecimal.valueOf(100.00));
        pedidoItemRepository.persist(item);
        pedidoGerenciado.setItems(java.util.List.of(item));

        pagamentoService.processarPagamento(pedidoGerenciado.getId(), new PagamentoPixDTO());
        pagamentoService.simularConfirmacao(pedidoGerenciado.getId());

        // Confirmação não deve incrementar novamente o cupom já reservado
        assertEquals(1, cupom.getUsosRealizados());
        // Confirmação duplicada deve falhar
        assertThrows(BadRequestException.class, () -> pagamentoService.simularConfirmacao(pedidoGerenciado.getId()));

        // Estorno devolve estoque (+2 -> 6) e libera cupom (1 -> 0)
        pagamentoService.simularEstorno(pedidoGerenciado.getId());
        assertEquals(6, jogo.getEstoqueDisponivel());
        assertEquals(0, cupom.getUsosRealizados());
        assertEquals(PedidoStatus.ESTORNADO, pedidoGerenciado.getStatus());

        // Estorno duplicado deve falhar sem alterar estoque/cupom novamente
        assertThrows(BadRequestException.class, () -> pagamentoService.simularEstorno(pedidoGerenciado.getId()));
        assertEquals(6, jogo.getEstoqueDisponivel());
        assertEquals(0, cupom.getUsosRealizados());
    }
}
