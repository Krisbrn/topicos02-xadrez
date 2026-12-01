package br.unitins.tp1.xadrez.e.comerce.DTO;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record CarrinhoItemUpdateDTO(
        @NotNull(message = "quantidade é obrigatória")
        @Min(value = 0, message = "quantidade não pode ser negativa")
        Integer quantidade) {
}
