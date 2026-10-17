package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;
import java.util.List;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record KitPecaRequestDTO(
    @NotNull(message = "A lista de itens não pode ser nula")
    List<ItemKitRequestDTO> itens,
    @NotNull(message = "O fabricante é obrigatório")
    @Positive(message = "O id do fabricante deve ser positivo")
    Long fabricanteId,
    @NotNull(message = "O custo de produção é obrigatório")
    @DecimalMin(value = "0.0", inclusive = false, message = "O custo de produção deve ser maior que 0")
    BigDecimal custoProducao
) {
}
