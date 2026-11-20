package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record KitPecaResponseDTO(
    Long id,
    List<ItemKitResponseDTO> itens,
    BigDecimal custoProducao,
    FabricanteResponseDTO fabricante,
    String imagemUrl,
    LocalDateTime dataCadastro
) {
}
