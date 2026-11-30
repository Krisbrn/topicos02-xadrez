package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.time.LocalDateTime;

public record TemaResponseDTO(
    Long id,
    String nome,
    String slug,
    String descricao,
    String corDestaque,
    boolean ativo,
    int ordemExibicao,
    boolean acessivelFrontend,
    LocalDateTime dataExclusao,
    String imagemUrl,
    LocalDateTime dataCadastro
) {
}
