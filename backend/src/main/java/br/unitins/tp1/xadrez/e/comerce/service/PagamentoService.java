package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Pagamento;

public interface PagamentoService {

    List<Pagamento> findAll();

    Pagamento findById(Long id);

    Pagamento findByPedidoId(Long pedidoId);

    Pagamento create(PagamentoRequestDTO dto);

    void update(Long id, PagamentoRequestDTO dto);

    void delete(Long id);

    java.util.List<Pagamento> findByUsuarioId(Long usuarioId);

    void estornar(Long id);

    /**
     * Processa um novo pagamento para um pedido.
     * 
     * @param pedidoId ID do pedido que será pago
     * @param dto DTO polimórfico contendo dados do pagamento
     * @return Pagamento criado com dados gerados (PIX QR code, boleto linha, etc)
     * @throws NotFoundException se pedido não existir
     * @throws WebApplicationException se pedido não estiver em AGUARDANDO_PAGAMENTO
     */
    Pagamento processarPagamento(Long pedidoId, PagamentoDTO dto);

    /**
     * Simula a aprovação/autorização de um pagamento.
     * Transição: PENDENTE → AUTORIZADO, e Pedido: AGUARDANDO_PAGAMENTO → PAGO
     * 
     * @param pedidoId ID do pedido cujo pagamento será simulado como aprovado
     * @throws NotFoundException se pagamento não existir
     */
    void simularConfirmacao(Long pedidoId);

    /**
     * Simula a recusa de um pagamento.
     * Transição: PENDENTE → RECUSADO, Pedido continua AGUARDANDO_PAGAMENTO
     * 
     * @param pedidoId ID do pedido cujo pagamento será simulado como recusado
     * @throws NotFoundException se pagamento não existir
     */
    void simularRecusa(Long pedidoId);

    /**
     * Simula o estorno de um pagamento aprovado.
     * Transição: AUTORIZADO → ESTORNADO, Pedido: PAGO → CANCELADO
     * 
     * @param pedidoId ID do pedido cujo pagamento será estornado
     * @throws NotFoundException se pagamento não existir
     */
    void simularEstorno(Long pedidoId);
}
