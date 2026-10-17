package br.unitins.tp1.xadrez.e.comerce.DTO;

public record EnderecoPedidoResponseDTO(
        String rua,
        String numero,
        String complemento,
        String cep,
        String cidade,
        String estado,
        String bairro) {
}
