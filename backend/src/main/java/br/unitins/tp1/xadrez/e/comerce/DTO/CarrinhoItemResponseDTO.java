package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;
import java.time.Instant;

public record CarrinhoItemResponseDTO(
        Long jogoId,
        String nome,
        String descricao,
        String imagemUrl,
        String temaNome,
        String temaSlug,
        String temaCorDestaque,
        BigDecimal precoUnitario,
        int quantidade,
        BigDecimal subtotal,
        int estoqueDisponivel,
        boolean disponivel,
        boolean estoqueInsuficiente,
        Instant adicionadoEm) {
}
