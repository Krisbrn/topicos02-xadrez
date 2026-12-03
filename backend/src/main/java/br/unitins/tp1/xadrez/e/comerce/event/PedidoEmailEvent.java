package br.unitins.tp1.xadrez.e.comerce.event;

import java.math.BigDecimal;
import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoItemResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.PagamentoMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Pagamento;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoItem;

public record PedidoEmailEvent(
        TipoNotificacaoPedido tipo,
        Long pedidoId,
        String clienteNome,
        String clienteEmail,
        BigDecimal subtotal,
        BigDecimal desconto,
        BigDecimal frete,
        BigDecimal taxas,
        BigDecimal valorTotal,
        String formaPagamento,
        String detalhePagamento,
        List<ItemResumo> itens) {

    public record ItemResumo(
            Long jogoId,
            String jogoNome,
            int quantidade,
            BigDecimal precoUnitario) {
    }

    public static PedidoEmailEvent fromEntities(
            TipoNotificacaoPedido tipo,
            Pedido pedido,
            Pagamento pagamento) {
        if (pedido == null || pedido.getUsuario() == null) {
            return null;
        }

        String nome = pedido.getUsuario().getNome();
        String email = pedido.getUsuario().getEmail();

        List<ItemResumo> itens = pedido.getItems() == null
                ? List.of()
                : pedido.getItems().stream()
                        .filter(item -> item != null && item.getJogo() != null)
                        .map(PedidoEmailEvent::toItemResumo)
                        .toList();

        PagamentoResponseDTO pagDto = pagamento != null ? PagamentoMapper.toResponseDTO(pagamento) : null;

        return new PedidoEmailEvent(
                tipo,
                pedido.getId(),
                nome,
                email,
                pedido.getSubtotal(),
                pedido.getDesconto(),
                pedido.getFrete(),
                pedido.getTaxas(),
                pedido.getValorTotal(),
                pagDto != null ? formatarTipoPagamento(pagDto.tipo()) : null,
                extrairDetalhePagamento(pagDto),
                itens);
    }

    public static PedidoEmailEvent fromDtos(
            TipoNotificacaoPedido tipo,
            PedidoResponseDTO pedido,
            PagamentoResponseDTO pagamento,
            String clienteNome) {
        if (pedido == null) {
            return null;
        }

        List<ItemResumo> itens = pedido.items() == null
                ? List.of()
                : pedido.items().stream()
                        .map(PedidoEmailEvent::toItemResumo)
                        .toList();

        return new PedidoEmailEvent(
                tipo,
                pedido.id(),
                clienteNome,
                pedido.usuarioEmail(),
                pedido.subtotal(),
                pedido.desconto(),
                pedido.frete(),
                pedido.taxas(),
                pedido.valorTotal(),
                pagamento != null ? formatarTipoPagamento(pagamento.tipo()) : null,
                extrairDetalhePagamento(pagamento),
                itens);
    }

    private static ItemResumo toItemResumo(PedidoItem item) {
        return new ItemResumo(
                item.getJogo().getId(),
                item.getJogo().getNome(),
                item.getQuantidade(),
                item.getPrecoUnitario());
    }

    private static ItemResumo toItemResumo(PedidoItemResponseDTO item) {
        return new ItemResumo(
                item.jogoId(),
                item.jogoNome(),
                item.quantidade(),
                item.precoUnitario());
    }

    private static String formatarTipoPagamento(String tipo) {
        if (tipo == null) {
            return null;
        }
        return switch (tipo.toUpperCase()) {
            case "PIX" -> "PIX";
            case "BOLETO" -> "Boleto Bancário";
            case "CARTAO_CREDITO" -> "Cartão de Crédito";
            case "CARTAO_DEBITO" -> "Cartão de Débito";
            default -> tipo;
        };
    }

    private static String extrairDetalhePagamento(PagamentoResponseDTO pag) {
        if (pag == null || pag.tipo() == null) {
            return null;
        }
        return switch (pag.tipo().toUpperCase()) {
            case "PIX" -> pag.chavePix() != null ? "Chave PIX Copia e Cola: " + pag.chavePix() : null;
            case "BOLETO" -> pag.linhaDigitavel() != null ? "Linha digitável: " + pag.linhaDigitavel() : null;
            case "CARTAO_CREDITO" -> {
                String bandeira = pag.bandeira() != null ? pag.bandeira() : "Cartão";
                String finalCartao = pag.ultimosDigitos() != null ? " final " + pag.ultimosDigitos() : "";
                String parcelas = pag.parcelas() != null ? " em " + pag.parcelas() + "x" : "";
                yield bandeira + finalCartao + parcelas;
            }
            case "CARTAO_DEBITO" -> {
                String banco = pag.banco() != null ? pag.banco() : "Débito";
                String finalCartao = pag.ultimosDigitos() != null ? " final " + pag.ultimosDigitos() : "";
                yield banco + finalCartao;
            }
            default -> null;
        };
    }
}
