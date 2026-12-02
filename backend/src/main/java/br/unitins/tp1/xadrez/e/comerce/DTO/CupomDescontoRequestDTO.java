package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;
import java.time.LocalDate;

import br.unitins.tp1.xadrez.e.comerce.model.TipoCupomDesconto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CupomDescontoRequestDTO(
    @NotBlank(message = "O codigo é obrigatório")
    @Size(max = 100, message = "O codigo deve ter no máximo 100 caracteres")
    String codigo,
    @NotNull(message = "O tipo do cupom é obrigatório")
    TipoCupomDesconto tipo,
    LocalDate dataValidade,
    Boolean ativo,
    Integer usoMaximo,
    Boolean porUsuario,
    BigDecimal valor
) {
}
