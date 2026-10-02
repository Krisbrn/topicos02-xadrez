package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;
import java.util.Set;

import com.fasterxml.jackson.annotation.JsonTypeName;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

@JsonTypeName("DIGITAL")
public record RelogioDigitalRequestDTO(
    @NotBlank(message = "O modelo não pode estar em branco")
    String modelo,
    @NotBlank(message = "As dimensões não podem estar em branco")
    String dimensoes,
    @NotNull(message = "O fabricante é obrigatório")
    @Positive(message = "O id do fabricante deve ser positivo")
    Long fabricanteId,
    @NotNull(message = "O custo de produção é obrigatório")
    @DecimalMin(value = "0.0", inclusive = false, message = "O custo de produção deve ser maior que 0")
    BigDecimal custoProducao,
    @NotNull(message = "O incremento é obrigatório")
    Integer incremento,
    @NotNull(message = "O displayDuplo é obrigatório")
    Boolean displayDuplo,
    @NotNull(message = "O temBuzzer é obrigatório")
    Boolean temBuzzer,
    @NotNull(message = "O modoTempo é obrigatório")
    @Size(min = 1, message = "O modoTempo deve conter pelo menos um valor")
    Set<@NotBlank(message = "O modo de tempo não pode estar em branco") String> modoTempo
) implements RelogioRequestDTO {
}
