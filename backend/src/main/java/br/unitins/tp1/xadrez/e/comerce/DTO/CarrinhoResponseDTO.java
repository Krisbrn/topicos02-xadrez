package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;
import java.util.List;

public record CarrinhoResponseDTO(
        List<CarrinhoItemResponseDTO> itens,
        int totalItensDistintos,
        int totalQuantidade,
        BigDecimal subtotal,
        boolean temIndisponiveis,
        Long expiraEmSegundos) {
}
