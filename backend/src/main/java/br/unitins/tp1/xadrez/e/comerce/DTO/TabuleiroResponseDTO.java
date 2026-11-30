package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record TabuleiroResponseDTO(
    Long id,
    String tamanho,
    String nomeTematico,
    BigDecimal custoProducao,
    MaterialResponseDTO material,
    FabricanteResponseDTO fabricante,
    TemaResumoDTO tema,
    String imagemUrl,
    boolean acessivelFrontend,
    LocalDateTime dataCadastro
) {
}
