package br.unitins.tp1.xadrez.e.comerce.DTO;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record CarrinhoItemRequestDTO(
        @NotNull(message = "jogoId é obrigatório")
        @Positive(message = "jogoId deve ser positivo")
        Long jogoId,

        @NotNull(message = "quantidade é obrigatória")
        @Min(value = 1, message = "quantidade deve ser no mínimo 1")
        Integer quantidade) {
}
