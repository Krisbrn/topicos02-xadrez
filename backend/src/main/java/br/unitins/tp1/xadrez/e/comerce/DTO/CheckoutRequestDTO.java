package br.unitins.tp1.xadrez.e.comerce.DTO;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record CheckoutRequestDTO(
        @NotNull(message = "enderecoId é obrigatório")
        @Positive(message = "enderecoId deve ser positivo")
        Long enderecoId,

        String cupomCodigo,

        @NotNull(message = "pagamento é obrigatório")
        @Valid
        PagamentoDTO pagamento) {
}
