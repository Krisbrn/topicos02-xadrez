package br.unitins.tp1.xadrez.e.comerce.DTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TemaRequestDTO(
    @NotBlank(message = "O nome do tema não pode estar em branco")
    @Size(min = 2, max = 100, message = "O nome do tema deve conter entre 2 e 100 caracteres")
    String nome,

    @Size(max = 120, message = "O slug deve ter no máximo 120 caracteres")
    String slug,

    @Size(max = 500, message = "A descrição deve ter no máximo 500 caracteres")
    String descricao,

    @Size(max = 20, message = "A cor de destaque deve ter no máximo 20 caracteres")
    String corDestaque,

    Boolean ativo,

    Integer ordemExibicao
) {
}
