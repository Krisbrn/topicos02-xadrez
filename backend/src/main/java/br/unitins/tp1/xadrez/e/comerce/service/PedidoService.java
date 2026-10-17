package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;


public interface PedidoService {

    List<Pedido> findAll(int page, int size);

    Pedido findById(Long id);

    List<Pedido> findByUsuarioId(Long usuarioId, int page, int size);

    Pedido create(PedidoRequestDTO dto);

    Pedido cancel(Long usuarioId, Long pedidoId);

    void delete(Long id);
}
