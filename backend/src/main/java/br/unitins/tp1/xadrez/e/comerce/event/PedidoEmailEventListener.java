package br.unitins.tp1.xadrez.e.comerce.event;

import br.unitins.tp1.xadrez.e.comerce.service.NotificacaoEmailService;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import jakarta.enterprise.event.TransactionPhase;
import jakarta.inject.Inject;

@ApplicationScoped
public class PedidoEmailEventListener {

    @Inject
    NotificacaoEmailService notificacaoEmailService;

    void onPedidoEmailEvent(@Observes(during = TransactionPhase.AFTER_SUCCESS) PedidoEmailEvent event) {
        notificacaoEmailService.enviarNotificacaoPedido(event);
    }
}
