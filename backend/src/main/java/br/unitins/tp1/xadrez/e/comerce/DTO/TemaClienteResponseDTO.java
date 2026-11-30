package br.unitins.tp1.xadrez.e.comerce.DTO;

public record TemaClienteResponseDTO(
    Long id,
    String nome,
    String slug,
    String descricao,
    String corDestaque,
    int ordemExibicao,
    String imagemUrl
) {
}
