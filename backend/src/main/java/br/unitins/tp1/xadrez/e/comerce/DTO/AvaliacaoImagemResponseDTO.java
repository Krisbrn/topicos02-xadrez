package br.unitins.tp1.xadrez.e.comerce.DTO;

public record AvaliacaoImagemResponseDTO(
        Long id,
        String url,
        String contentType,
        long tamanhoBytes,
        int ordem) {
}
