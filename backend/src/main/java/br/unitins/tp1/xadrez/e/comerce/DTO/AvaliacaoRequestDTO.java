package br.unitins.tp1.xadrez.e.comerce.DTO;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AvaliacaoRequestDTO(
        @NotNull(message = "Produto é obrigatório.")
        Long jogoId,

        @NotNull(message = "A nota de 1 a 5 estrelas é obrigatória.")
        @Min(value = 1, message = "A nota mínima é 1 estrela.")
        @Max(value = 5, message = "A nota máxima é 5 estrelas.")
        Integer nota,

        @Size(max = 120, message = "O título deve ter no máximo 120 caracteres.")
        String titulo,

        @Size(max = 2000, message = "O comentário deve ter no máximo 2000 caracteres.")
        String comentario) {
}
