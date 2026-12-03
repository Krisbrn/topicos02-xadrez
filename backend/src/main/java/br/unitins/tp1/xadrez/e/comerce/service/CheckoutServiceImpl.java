package br.unitins.tp1.xadrez.e.comerce.service;

import java.math.BigDecimal;
import java.util.List;

import org.jboss.logging.Logger;

import br.unitins.tp1.xadrez.e.comerce.DTO.CarrinhoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CheckoutPreviewResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CheckoutRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CheckoutResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoItemRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.event.PedidoEmailEvent;
import br.unitins.tp1.xadrez.e.comerce.event.TipoNotificacaoPedido;
import br.unitins.tp1.xadrez.e.comerce.mapper.PagamentoMapper;
import br.unitins.tp1.xadrez.e.comerce.mapper.PedidoMapper;
import br.unitins.tp1.xadrez.e.comerce.model.CupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.Pagamento;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.TipoCupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.util.MoneyUtil;
import io.quarkus.narayana.jta.QuarkusTransaction;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Event;
import jakarta.inject.Inject;
import jakarta.ws.rs.BadRequestException;

@ApplicationScoped
public class CheckoutServiceImpl implements CheckoutService {

    private static final Logger LOG = Logger.getLogger(CheckoutServiceImpl.class);
    private static final BigDecimal FRETE_PADRAO = BigDecimal.valueOf(20);
    private static final BigDecimal ALIQUOTA_TAXAS = new BigDecimal("0.05");

    @Inject
    CarrinhoService carrinhoService;

    @Inject
    UsuarioService usuarioService;

    @Inject
    PedidoService pedidoService;

    @Inject
    PagamentoService pagamentoService;

    @Inject
    Event<PedidoEmailEvent> pedidoEmailEvent;

    @Override
    public CheckoutPreviewResponseDTO preview(String cupomCodigo) {
        CarrinhoResponseDTO carrinho = carrinhoService.obterMeuCarrinho();
        Usuario usuario = usuarioService.obterOuCriarUsuarioLocal();

        boolean carrinhoVazio = carrinho.itens() == null || carrinho.itens().isEmpty();
        BigDecimal subtotal = MoneyUtil.scale(carrinho.subtotal() != null ? carrinho.subtotal() : BigDecimal.ZERO);

        CupomDesconto cupom = pedidoService.resolverEValidarCupom(cupomCodigo, usuario);

        BigDecimal desconto = carrinhoVazio || cupom == null
                ? MoneyUtil.scale(BigDecimal.ZERO)
                : cupom.calcularDesconto(subtotal);

        BigDecimal frete = carrinhoVazio
                ? MoneyUtil.scale(BigDecimal.ZERO)
                : (cupom != null && cupom.getTipo() == TipoCupomDesconto.FRETEGRATIS
                        ? MoneyUtil.scale(BigDecimal.ZERO)
                        : MoneyUtil.scale(FRETE_PADRAO));

        BigDecimal taxas = carrinhoVazio
                ? MoneyUtil.scale(BigDecimal.ZERO)
                : MoneyUtil.scale(subtotal.multiply(ALIQUOTA_TAXAS));

        BigDecimal valorTotal = carrinhoVazio
                ? MoneyUtil.scale(BigDecimal.ZERO)
                : MoneyUtil.scale(subtotal.subtract(desconto).add(frete).add(taxas));

        boolean cadastroCompleto = usuario.isCadastroCompleto();
        boolean prontoParaFinalizar = !carrinhoVazio && !carrinho.temIndisponiveis() && cadastroCompleto;

        return new CheckoutPreviewResponseDTO(
                carrinho,
                subtotal,
                desconto,
                frete,
                taxas,
                valorTotal,
                cupom != null ? cupom.getCodigo() : null,
                cupom != null && cupom.getTipo() != null ? cupom.getTipo().name() : null,
                cupom != null,
                cadastroCompleto,
                prontoParaFinalizar);
    }

    @Override
    public CheckoutResponseDTO finalizarCheckout(CheckoutRequestDTO dto) {
        CarrinhoResponseDTO carrinho = carrinhoService.obterMeuCarrinho();

        if (carrinho.itens() == null || carrinho.itens().isEmpty()) {
            throw new BadRequestException("Seu carrinho está vazio");
        }

        if (carrinho.temIndisponiveis()) {
            throw new BadRequestException(
                    "Existem itens indisponíveis ou com estoque insuficiente no seu carrinho. Revise antes de finalizar.");
        }

        List<PedidoItemRequestDTO> items = carrinho.itens().stream()
                .map(item -> new PedidoItemRequestDTO(item.jogoId(), item.quantidade()))
                .toList();

        // Executa criação do pedido (com baixa de estoque) + processamento do pagamento na mesma transação JPA.
        // Se qualquer etapa falhar, sofre rollback completo e o carrinho no Redis permanece intacto.
        final String[] clienteNomeHolder = new String[1];
        CheckoutResponseDTO result = QuarkusTransaction.requiringNew().call(() -> {
            Usuario usuario = usuarioService.obterOuCriarUsuarioLocal();

            if (!usuario.isCadastroCompleto()) {
                throw new BadRequestException(
                        "É necessário completar seus dados pessoais e cadastrar ao menos um endereço antes de finalizar a compra.");
            }

            clienteNomeHolder[0] = usuario.getNome();

            PedidoRequestDTO pedidoDto = new PedidoRequestDTO(
                    usuario.getId(),
                    items,
                    dto.enderecoId(),
                    dto.cupomCodigo());

            Pedido pedido = pedidoService.create(pedidoDto);
            Pagamento pagamento = pagamentoService.processarPagamento(pedido.getId(), dto.pagamento());

            return new CheckoutResponseDTO(
                    PedidoMapper.toResponseDTO(pedido),
                    PagamentoMapper.toResponseDTO(pagamento));
        });

        // Somente após o commit bem-sucedido no PostgreSQL, limpa o carrinho no Redis e dispara o e-mail.
        try {
            carrinhoService.limparMeuCarrinho();
        } catch (RuntimeException ex) {
            LOG.warnf(ex, "Pedido #%d criado, mas houve falha ao limpar o carrinho no Redis", result.pedido().id());
        }

        PedidoEmailEvent emailEvent = PedidoEmailEvent.fromDtos(
                TipoNotificacaoPedido.PEDIDO_CRIADO,
                result.pedido(),
                result.pagamento(),
                clienteNomeHolder[0]);
        if (emailEvent != null) {
            pedidoEmailEvent.fire(emailEvent);
        }

        return result;
    }
}
