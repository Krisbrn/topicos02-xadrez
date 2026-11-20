package br.unitins.tp1.xadrez.e.comerce.DTO;

public record TabuleiroClienteResponseDTO(
    Long id,
    String tamanho,
    MaterialResponseDTO material,
    FabricanteClienteResponseDTO fabricante,
    String imagemUrl
) {
}