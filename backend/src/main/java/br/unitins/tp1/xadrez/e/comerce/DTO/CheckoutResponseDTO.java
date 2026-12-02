package br.unitins.tp1.xadrez.e.comerce.DTO;

public record CheckoutResponseDTO(
        PedidoResponseDTO pedido,
        PagamentoResponseDTO pagamento) {
}
