package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.model.CupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;


public interface PedidoService {

    List<Pedido> findAll(int page, int size);

    Pedido findById(Long id);

    List<Pedido> findByUsuarioId(Long usuarioId, int page, int size);

    Pedido create(PedidoRequestDTO dto);

    Pedido cancel(Long usuarioId, Long pedidoId);

    Pedido updateStatus(Long id, PedidoStatus novoStatus);

    void delete(Long id);

    CupomDesconto resolverEValidarCupom(String cupomCodigo, Usuario usuario);
}
