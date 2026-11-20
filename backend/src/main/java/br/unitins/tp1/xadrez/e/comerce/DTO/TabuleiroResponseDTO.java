package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record TabuleiroResponseDTO(
    Long id,
    String tamanho,
    BigDecimal custoProducao,
    MaterialResponseDTO material,
    FabricanteResponseDTO fabricante,
    String imagemUrl,
    LocalDateTime dataCadastro
) {
}
