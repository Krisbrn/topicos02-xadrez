package br.unitins.tp1.xadrez.e.comerce.DTO;

public record JogoXadrezSimplesResponseDTO(
        Long id,
        String nome,
        Double preco,
        String imagemUrl,
        double mediaAvaliacoes,
        long totalAvaliacoes) {
}