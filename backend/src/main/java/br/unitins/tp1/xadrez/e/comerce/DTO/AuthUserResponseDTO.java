package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.util.List;

public record AuthUserResponseDTO(
        String id,
        String username,
        String email,
        String nome,
        List<String> roles
) {
}
