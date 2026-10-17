package br.unitins.tp1.xadrez.e.comerce.mapper;

import br.unitins.tp1.xadrez.e.comerce.DTO.ClienteRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.ClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Cliente;
import br.unitins.tp1.xadrez.e.comerce.model.Endereco;

public class ClienteMapper {

    public static Cliente toEntity(ClienteRequestDTO dto) {
        if (dto == null) {
            return null;
        }

        Cliente cliente = new Cliente();
        cliente.setNome(dto.nome());
        cliente.setCpf(dto.cpf());
        cliente.setEmail(dto.email());
        cliente.setTelefone(dto.telefone());

        if (dto.endereco() != null) {
            Endereco endereco = EnderecoMapper.toEntity(dto.endereco(), null);
            cliente.setEndereco(endereco);
        }

        return cliente;
    }

    public static ClienteResponseDTO toResponseDTO(Cliente cliente) {
        if (cliente == null) {
            return null;
        }

        return new ClienteResponseDTO(
                cliente.getId(),
                cliente.getNome(),
                cliente.getCpf(),
                cliente.getEmail(),
                cliente.getTelefone(),
                cliente.getEndereco() != null ? EnderecoMapper.toResponseDTO(cliente.getEndereco()) : null,
                cliente.getDataCadastro()
        );
    }
}
