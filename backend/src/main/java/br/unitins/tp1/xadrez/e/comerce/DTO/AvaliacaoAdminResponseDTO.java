package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.time.LocalDateTime;
import java.util.List;

public record AvaliacaoAdminResponseDTO(
        Long id,
        Long jogoId,
        String jogoNome,
        Long pedidoId,
        Long usuarioId,
        String usuarioNome,
        String usuarioEmail,
        Integer nota,
        String titulo,
        String comentario,
        boolean compraVerificada,
        boolean acessivelFrontend,
        List<AvaliacaoImagemResponseDTO> imagens,
        LocalDateTime dataCadastro,
        LocalDateTime dataExclusao) {
}
