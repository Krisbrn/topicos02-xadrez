package br.unitins.tp1.xadrez.e.comerce.DTO;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record PedidoItemRequestDTO(
        @NotNull(message = "jogoId é obrigatório")
        Long jogoId,
        @Min(value = 1, message = "quantidade deve ser maior que zero")
        int quantidade) {
}
