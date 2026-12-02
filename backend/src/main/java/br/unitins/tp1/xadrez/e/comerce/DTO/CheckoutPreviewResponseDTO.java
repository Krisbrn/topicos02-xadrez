package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;

public record CheckoutPreviewResponseDTO(
        CarrinhoResponseDTO carrinho,
        BigDecimal subtotal,
        BigDecimal desconto,
        BigDecimal frete,
        BigDecimal taxas,
        BigDecimal valorTotal,
        String cupomCodigo,
        String cupomTipo,
        boolean cupomAplicado,
        boolean cadastroCompleto,
        boolean prontoParaFinalizar) {
}
