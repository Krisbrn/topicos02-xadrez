package br.unitins.tp1.xadrez.e.comerce.DTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record JogoXadrezRequestDTO(
    @NotBlank(message = "O nome não pode estar em branco")
    @Size(max = 100, message = "O nome deve ter no máximo 100 caracteres")
    String nome,
    @NotNull(message = "O preço é obrigatório")
    @Positive(message = "O preço deve ser positivo")
    Double preco,
    @NotBlank(message = "A descrição não pode estar em branco")
    @Size(max = 255, message = "A descrição deve ter no máximo 255 caracteres")
    String descricao,
    @NotNull(message = "O estoque é obrigatório")
    @Positive(message = "O estoque deve ser positivo")
    Integer estoqueDisponivel,
    @NotNull(message = "O kit de peças é obrigatório")
    Long kitPecaId,
    @NotNull(message = "O tabuleiro é obrigatório")
    Long tabuleiroId,
    Long relogioId,
    Long temaId
) {
    public JogoXadrezRequestDTO(
            String nome,
            Double preco,
            String descricao,
            Integer estoqueDisponivel,
            Long kitPecaId,
            Long tabuleiroId,
            Long relogioId) {
        this(nome, preco, descricao, estoqueDisponivel, kitPecaId, tabuleiroId, relogioId, null);
    }
}
