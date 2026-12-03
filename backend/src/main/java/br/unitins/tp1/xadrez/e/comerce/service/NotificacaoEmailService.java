package br.unitins.tp1.xadrez.e.comerce.service;

import br.unitins.tp1.xadrez.e.comerce.event.PedidoEmailEvent;

public interface NotificacaoEmailService {

    void enviarNotificacaoPedido(PedidoEmailEvent event);
}
