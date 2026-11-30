package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record TabuleiroRequestDTO(
    @NotBlank(message = "O tamanho não pode estar em branco")
    @Size(min = 2, max = 50, message = "O tamanho deve conter entre 2 a 50 caracteres")
    String tamanho,
    @NotNull(message = "O material é obrigatório")
    @Positive(message = "O id do material deve ser positivo")
    Long materialId,
    @NotNull(message = "O fabricante é obrigatório")
    @Positive(message = "O id do fabricante deve ser positivo")
    Long fabricanteId,
    @NotNull(message = "O custo de produção é obrigatório")
    @DecimalMin(value = "0.0", inclusive = false, message = "O custo de produção deve ser maior que 0")
    BigDecimal custoProducao,
    @Size(max = 120, message = "O nome temático deve ter no máximo 120 caracteres")
    String nomeTematico,
    Long temaId
) {
    public TabuleiroRequestDTO(String tamanho, Long materialId, Long fabricanteId, BigDecimal custoProducao) {
        this(tamanho, materialId, fabricanteId, custoProducao, null, null);
    }
}
