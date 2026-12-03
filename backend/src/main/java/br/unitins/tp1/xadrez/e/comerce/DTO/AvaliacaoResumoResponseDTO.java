package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.util.List;

public record AvaliacaoResumoResponseDTO(
        Long jogoId,
        double mediaEstrelas,
        long totalAvaliacoes,
        long totalComFotos,
        List<DistribuicaoNotaDTO> distribuicao) {
}
