package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record RelogioResponseDTO(
    Long id,
    String modelo,
    String dimensoes,
    BigDecimal custoProducao,
    FabricanteResponseDTO fabricante,
    RelogioDigitalResponseDTO relogioDigital,
    RelogioAnalogicoResponseDTO relogioAnalogico,
    String imagemUrl,
    LocalDateTime dataCadastro
) {
}
