package br.unitins.tp1.xadrez.e.comerce.DTO;

public record AvaliacaoElegibilidadeResponseDTO(
        Long jogoId,
        boolean podeAvaliar,
        boolean jaAvaliou,
        String motivo,
        Long pedidoElegivelId,
        AvaliacaoResponseDTO avaliacaoExistente) {
}
