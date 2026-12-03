package br.unitins.tp1.xadrez.e.comerce.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.event.PedidoEmailEvent;
import br.unitins.tp1.xadrez.e.comerce.event.TipoNotificacaoPedido;
import io.quarkus.mailer.Mail;
import io.quarkus.mailer.MockMailbox;
import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.enterprise.event.Event;
import jakarta.inject.Inject;
import jakarta.transaction.TransactionManager;

@QuarkusTest
class NotificacaoEmailServiceImplTest {

    @Inject
    NotificacaoEmailService notificacaoEmailService;

    @Inject
    Event<PedidoEmailEvent> pedidoEmailEvent;

    @Inject
    MockMailbox mailbox;

    @Inject
    TransactionManager transactionManager;

    @BeforeEach
    void setUp() {
        mailbox.clear();
    }

    @Test
    void shouldSendPedidoCriadoEmailWithPixDetailsAndEscapedHtml() {
        PedidoEmailEvent event = new PedidoEmailEvent(
                TipoNotificacaoPedido.PEDIDO_CRIADO,
                42L,
                "Samuel <script>alert(1)</script>",
                "samuel@xadrez.com",
                new BigDecimal("449.90"),
                new BigDecimal("20.00"),
                new BigDecimal("20.00"),
                new BigDecimal("22.50"),
                new BigDecimal("472.40"),
                "PIX",
                "Chave PIX Copia e Cola: pix-uuid-123",
                List.of(new PedidoEmailEvent.ItemResumo(7L, "Jogo Staunton Madeira", 1, new BigDecimal("449.90"))));

        notificacaoEmailService.enviarNotificacaoPedido(event);

        List<Mail> sent = mailbox.getMailsSentTo("samuel@xadrez.com");
        assertEquals(1, sent.size());

        Mail mail = sent.getFirst();
        assertTrue(mail.getSubject().contains("Pedido #42"));
        assertTrue(mail.getHtml().contains("pix-uuid-123"));
        assertTrue(mail.getHtml().contains("Jogo Staunton Madeira"));
        assertTrue(mail.getHtml().contains("/meus-pedidos/42"));
        assertFalse(mail.getHtml().contains("<script>"));
        assertTrue(mail.getHtml().contains("&lt;script&gt;"));
    }

    @Test
    void shouldIncludeReviewLinkWhenPedidoIsEntregue() {
        PedidoEmailEvent event = new PedidoEmailEvent(
                TipoNotificacaoPedido.PEDIDO_ENTREGUE,
                99L,
                "Maria Silva",
                "maria@xadrez.com",
                new BigDecimal("300.00"),
                BigDecimal.ZERO,
                new BigDecimal("20.00"),
                new BigDecimal("15.00"),
                new BigDecimal("335.00"),
                null,
                null,
                List.of(new PedidoEmailEvent.ItemResumo(12L, "Batalha em Asgard", 1, new BigDecimal("300.00"))));

        notificacaoEmailService.enviarNotificacaoPedido(event);

        List<Mail> sent = mailbox.getMailsSentTo("maria@xadrez.com");
        assertEquals(1, sent.size());
        assertTrue(sent.getFirst().getSubject().contains("Avalie sua compra"));
        assertTrue(sent.getFirst().getHtml().contains("/produtos/12"));
        assertTrue(sent.getFirst().getHtml().contains("Avaliar produto"));
    }

    @Test
    void shouldIgnoreEventWithoutRecipientEmail() {
        PedidoEmailEvent event = new PedidoEmailEvent(
                TipoNotificacaoPedido.PAGAMENTO_CONFIRMADO,
                15L,
                "Sem Email",
                "   ",
                BigDecimal.TEN,
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                BigDecimal.TEN,
                "PIX",
                null,
                List.of());

        notificacaoEmailService.enviarNotificacaoPedido(event);
        assertEquals(0, mailbox.getTotalMessagesSent());
    }

    @Test
    void shouldSendEmailOnlyAfterTransactionCommitAndSkipOnRollback() {
        PedidoEmailEvent eventoCommit = new PedidoEmailEvent(
                TipoNotificacaoPedido.PAGAMENTO_CONFIRMADO,
                101L,
                "Cliente Commit",
                "commit@xadrez.com",
                BigDecimal.valueOf(100),
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                BigDecimal.valueOf(100),
                "PIX",
                null,
                List.of());

        QuarkusTransaction.requiringNew().run(() -> pedidoEmailEvent.fire(eventoCommit));
        assertEquals(1, mailbox.getMailsSentTo("commit@xadrez.com").size());

        PedidoEmailEvent eventoRollback = new PedidoEmailEvent(
                TipoNotificacaoPedido.PAGAMENTO_CONFIRMADO,
                102L,
                "Cliente Rollback",
                "rollback@xadrez.com",
                BigDecimal.valueOf(100),
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                BigDecimal.valueOf(100),
                "PIX",
                null,
                List.of());

        assertThrows(RuntimeException.class, () -> QuarkusTransaction.requiringNew().run(() -> {
            pedidoEmailEvent.fire(eventoRollback);
            try {
                transactionManager.setRollbackOnly();
            } catch (Exception e) {
                throw new RuntimeException(e);
            }
        }));

        assertEquals(0, mailbox.getMailsSentTo("rollback@xadrez.com").size());
    }
}
