package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;
import java.time.LocalDateTime;


public record JogoXadrezResponseDTO(
    Long id,
    String nome,
    double preco,
    BigDecimal custoProducao,
    String descricao,
    int estoqueDisponivel,
    KitPecaResponseDTO kitPeca,
    TabuleiroResponseDTO tabuleiro,
    RelogioResponseDTO relogio,
    String imagemUrl,
    LocalDateTime dataCadastro
) {
}
