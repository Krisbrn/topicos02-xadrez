package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record KitPecaResponseDTO(
    Long id,
    String nome,
    List<ItemKitResponseDTO> itens,
    BigDecimal custoProducao,
    FabricanteResponseDTO fabricante,
    TemaResumoDTO tema,
    String imagemUrl,
    boolean acessivelFrontend,
    LocalDateTime dataCadastro
) {
}
