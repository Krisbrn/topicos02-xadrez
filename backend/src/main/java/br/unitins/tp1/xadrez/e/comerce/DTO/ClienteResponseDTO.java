package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.time.LocalDateTime;

public record ClienteResponseDTO(
        Long id,
        String nome,
        String cpf,
        String email,
        String telefone,
        EnderecoResponseDTO endereco,
        LocalDateTime dataCadastro
) {
}
