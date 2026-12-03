package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.util.List;

public record AvaliacaoPaginaResponseDTO<T>(
        List<T> items,
        long totalElements,
        int page,
        int size,
        int totalPages) {
}
