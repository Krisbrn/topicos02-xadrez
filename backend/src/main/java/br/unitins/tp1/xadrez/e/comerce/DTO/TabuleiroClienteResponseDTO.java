package br.unitins.tp1.xadrez.e.comerce.DTO;

public record TabuleiroClienteResponseDTO(
    Long id,
    String tamanho,
    String nomeTematico,
    MaterialResponseDTO material,
    FabricanteClienteResponseDTO fabricante,
    TemaResumoDTO tema,
    String imagemUrl
) {
}
