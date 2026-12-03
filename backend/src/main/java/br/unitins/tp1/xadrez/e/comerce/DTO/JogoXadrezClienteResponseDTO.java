package br.unitins.tp1.xadrez.e.comerce.DTO;

public record JogoXadrezClienteResponseDTO(
    Long id,
    String nome,
    double preco,
    String descricao,
    int estoqueDisponivel,
    KitPecaClienteResponseDTO kitPeca,
    TabuleiroClienteResponseDTO tabuleiro,
    RelogioClienteResponseDTO relogio,
    TemaResumoDTO tema,
    String imagemUrl,
    double mediaAvaliacoes,
    long totalAvaliacoes
) {
}
