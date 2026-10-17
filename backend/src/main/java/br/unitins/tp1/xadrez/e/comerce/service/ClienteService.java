package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.ClienteRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Cliente;

public interface ClienteService {
    List<Cliente> findAll();

    Cliente findById(Long id);

    Cliente create(ClienteRequestDTO dto);

    void update(Long id, ClienteRequestDTO dto);

    void delete(Long id);
}
