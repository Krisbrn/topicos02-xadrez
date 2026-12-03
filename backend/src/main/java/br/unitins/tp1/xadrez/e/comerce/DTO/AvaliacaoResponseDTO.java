package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.time.LocalDateTime;
import java.util.List;

public record AvaliacaoResponseDTO(
        Long id,
        Long jogoId,
        String jogoNome,
        Long pedidoId,
        String autorNome,
        Integer nota,
        String titulo,
        String comentario,
        boolean compraVerificada,
        List<AvaliacaoImagemResponseDTO> imagens,
        LocalDateTime dataCadastro,
        LocalDateTime dataAtualizacao) {
}
