package br.unitins.tp1.xadrez.e.comerce.service;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.util.Locale;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import br.unitins.tp1.xadrez.e.comerce.event.PedidoEmailEvent;
import br.unitins.tp1.xadrez.e.comerce.event.TipoNotificacaoPedido;
import io.quarkus.mailer.Mail;
import io.quarkus.mailer.Mailer;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

@ApplicationScoped
public class NotificacaoEmailServiceImpl implements NotificacaoEmailService {

    private static final Logger LOG = Logger.getLogger(NotificacaoEmailServiceImpl.class);
    private static final Locale PT_BR = Locale.of("pt", "BR");

    @Inject
    Mailer mailer;

    @ConfigProperty(name = "app.mail.enabled", defaultValue = "true")
    boolean mailEnabled;

    @ConfigProperty(name = "app.frontend.url", defaultValue = "http://localhost:4200")
    String frontendUrl;

    @Override
    public void enviarNotificacaoPedido(PedidoEmailEvent event) {
        if (!mailEnabled || event == null) {
            return;
        }

        if (event.clienteEmail() == null || event.clienteEmail().isBlank()) {
            LOG.debugf("Ignorando notificação %s do pedido #%s: destinatário sem e-mail.",
                    event.tipo(), event.pedidoId());
            return;
        }

        String subject = montarAssunto(event);
        String html = montarHtml(event);
        String text = montarTextoPlano(event);

        try {
            Mail mail = Mail.withHtml(event.clienteEmail().trim(), subject, html)
                    .setText(text);
            mailer.send(mail);
            LOG.infof("E-mail [%s] enviado para %s (Pedido #%s)",
                    event.tipo(), event.clienteEmail(), event.pedidoId());
        } catch (RuntimeException ex) {
            // Falhas no servidor SMTP (ex.: MailHog indisponível) não devem quebrar a operação de negócio
            LOG.warnf(ex, "Falha ao enviar e-mail [%s] para %s (Pedido #%s)",
                    event.tipo(), event.clienteEmail(), event.pedidoId());
        }
    }

    private String montarAssunto(PedidoEmailEvent event) {
        Long id = event.pedidoId();
        return switch (event.tipo()) {
            case PEDIDO_CRIADO -> "Gambito Store — Pedido #" + id + " recebido!";
            case PAGAMENTO_CONFIRMADO -> "Gambito Store — Pagamento aprovado do Pedido #" + id;
            case PAGAMENTO_RECUSADO -> "Gambito Store — Pagamento recusado no Pedido #" + id;
            case PEDIDO_ENVIADO -> "Gambito Store — Pedido #" + id + " saiu para entrega!";
            case PEDIDO_ENTREGUE -> "Gambito Store — Pedido #" + id + " entregue! Avalie sua compra";
            case PEDIDO_CANCELADO -> "Gambito Store — Pedido #" + id + " cancelado";
            case PEDIDO_ESTORNADO -> "Gambito Store — Estorno confirmado do Pedido #" + id;
        };
    }

    private String montarHtml(PedidoEmailEvent event) {
        String baseUrl = normalizedFrontendUrl();
        String pedidoUrl = baseUrl + "/meus-pedidos/" + event.pedidoId();
        String saudacaoNome = hasText(event.clienteNome()) ? escapeHtml(event.clienteNome().trim()) : "Enxadrista";

        String titulo = switch (event.tipo()) {
            case PEDIDO_CRIADO -> "Recebemos o seu pedido #" + event.pedidoId();
            case PAGAMENTO_CONFIRMADO -> "Pagamento confirmado!";
            case PAGAMENTO_RECUSADO -> "Não foi possível aprovar seu pagamento";
            case PEDIDO_ENVIADO -> "Seu pedido está a caminho!";
            case PEDIDO_ENTREGUE -> "Pedido entregue com sucesso!";
            case PEDIDO_CANCELADO -> "Seu pedido foi cancelado";
            case PEDIDO_ESTORNADO -> "Estorno processado com sucesso";
        };

        String corCabecalho = switch (event.tipo()) {
            case PAGAMENTO_CONFIRMADO, PEDIDO_ENTREGUE -> "#15803d";
            case PAGAMENTO_RECUSADO, PEDIDO_CANCELADO, PEDIDO_ESTORNADO -> "#b91c1c";
            default -> "#1976d2";
        };

        String mensagemPrincipal = switch (event.tipo()) {
            case PEDIDO_CRIADO ->
                    "Seu pedido foi registrado e os itens já estão reservados no nosso estoque. Assim que o pagamento for confirmado, iniciaremos o envio.";
            case PAGAMENTO_CONFIRMADO ->
                    "O pagamento do seu pedido #" + event.pedidoId() + " foi aprovado! Estamos preparando seu conjunto de xadrez para envio.";
            case PAGAMENTO_RECUSADO ->
                    "O pagamento do pedido #" + event.pedidoId() + " foi recusado. Acesse os detalhes do pedido para acompanhar ou tentar novamente.";
            case PEDIDO_ENVIADO ->
                    "Boas notícias! Seu pedido #" + event.pedidoId() + " saiu para entrega e em breve chegará no endereço informado.";
            case PEDIDO_ENTREGUE ->
                    "Seu pedido #" + event.pedidoId() + " foi marcado como entregue. Esperamos que aproveite cada partida! Conte para outros jogadores o que achou dos produtos:";
            case PEDIDO_CANCELADO ->
                    "O pedido #" + event.pedidoId() + " foi cancelado conforme solicitado. Os itens e eventual cupom foram liberados.";
            case PEDIDO_ESTORNADO ->
                    "O estorno do pagamento do pedido #" + event.pedidoId() + " foi concluído e o pedido foi encerrado.";
        };

        StringBuilder body = new StringBuilder();
        body.append("<!DOCTYPE html><html lang=\"pt-BR\"><body style=\"margin:0;padding:24px;background:#f5f7fa;font-family:Arial,sans-serif;color:#1f2937;\">");
        body.append("<div style=\"max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;\">");

        // Header
        body.append("<div style=\"background:").append(corCabecalho).append(";color:#ffffff;padding:24px;\">");
        body.append("<div style=\"font-size:13px;letter-spacing:0.06em;text-transform:uppercase;opacity:0.9;\">Gambito Store — Xadrez E-Commerce</div>");
        body.append("<h1 style=\"margin:8px 0 0;font-size:22px;line-height:1.3;\">").append(escapeHtml(titulo)).append("</h1>");
        body.append("</div>");

        // Conteúdo
        body.append("<div style=\"padding:24px;\">");
        body.append("<p style=\"margin:0 0 12px;font-size:15px;\">Olá, <strong>").append(saudacaoNome).append("</strong>!</p>");
        body.append("<p style=\"margin:0 0 20px;font-size:15px;line-height:1.55;color:#374151;\">")
                .append(escapeHtml(mensagemPrincipal)).append("</p>");

        // Dados de pagamento (quando houver)
        if (hasText(event.formaPagamento()) || hasText(event.detalhePagamento())) {
            body.append("<div style=\"background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px 16px;margin-bottom:20px;\">");
            if (hasText(event.formaPagamento())) {
                body.append("<div style=\"font-size:13px;color:#475569;\">Forma de pagamento: <strong>")
                        .append(escapeHtml(event.formaPagamento())).append("</strong></div>");
            }
            if (hasText(event.detalhePagamento())) {
                body.append("<div style=\"margin-top:6px;font-size:13px;color:#0f172a;word-break:break-all;\">")
                        .append(escapeHtml(event.detalhePagamento())).append("</div>");
            }
            body.append("</div>");
        }

        // Lista de itens
        if (event.itens() != null && !event.itens().isEmpty()) {
            body.append("<h2 style=\"margin:0 0 10px;font-size:15px;color:#111827;\">Itens do pedido</h2>");
            body.append("<table style=\"width:100%;border-collapse:collapse;margin-bottom:18px;font-size:14px;\">");
            for (PedidoEmailEvent.ItemResumo item : event.itens()) {
                body.append("<tr style=\"border-bottom:1px solid #f1f5f9;\">");
                body.append("<td style=\"padding:8px 0;color:#111827;\">")
                        .append(item.quantidade()).append("x ").append(escapeHtml(item.jogoNome()));
                if (event.tipo() == TipoNotificacaoPedido.PEDIDO_ENTREGUE && item.jogoId() != null) {
                    String avaliacaoUrl = baseUrl + "/produtos/" + item.jogoId();
                    body.append(" &nbsp;<a href=\"").append(avaliacaoUrl)
                            .append("\" style=\"color:#1976d2;font-weight:bold;text-decoration:none;\">Avaliar produto →</a>");
                }
                body.append("</td>");
                body.append("<td style=\"padding:8px 0;text-align:right;color:#374151;white-space:nowrap;\">")
                        .append(formatMoney(item.precoUnitario())).append("</td>");
                body.append("</tr>");
            }
            body.append("</table>");
        }

        // Totais
        if (event.valorTotal() != null) {
            body.append("<div style=\"border-top:1px solid #e5e7eb;padding-top:12px;margin-bottom:22px;font-size:14px;\">");
            appendResumoLinha(body, "Subtotal", event.subtotal());
            if (event.desconto() != null && event.desconto().compareTo(BigDecimal.ZERO) > 0) {
                appendResumoLinha(body, "Desconto", event.desconto().negate());
            }
            appendResumoLinha(body, "Frete", event.frete());
            appendResumoLinha(body, "Taxas", event.taxas());
            body.append("<div style=\"display:flex;justify-content:space-between;margin-top:8px;font-size:16px;font-weight:bold;color:#111827;\">");
            body.append("<span>Total</span><span>").append(formatMoney(event.valorTotal())).append("</span>");
            body.append("</div></div>");
        }

        // CTA
        body.append("<div style=\"text-align:center;margin-top:20px;\">");
        body.append("<a href=\"").append(pedidoUrl)
                .append("\" style=\"display:inline-block;background:#1976d2;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:bold;font-size:14px;\">");
        body.append("Acompanhar Pedido #").append(event.pedidoId());
        body.append("</a></div>");

        body.append("</div>");
        body.append("<div style=\"background:#f9fafb;border-top:1px solid #e5e7eb;padding:14px 24px;font-size:12px;color:#6b7280;text-align:center;\">");
        body.append("Gambito Store — E-mail automático transacional.");
        body.append("</div></div></body></html>");

        return body.toString();
    }

    private String montarTextoPlano(PedidoEmailEvent event) {
        String baseUrl = normalizedFrontendUrl();
        String nome = hasText(event.clienteNome()) ? event.clienteNome().trim() : "Enxadrista";
        StringBuilder sb = new StringBuilder();
        sb.append("Olá, ").append(nome).append("!\n\n");
        sb.append("Atualização do seu Pedido #").append(event.pedidoId())
                .append(" (").append(event.tipo()).append(").\n");
        if (event.valorTotal() != null) {
            sb.append("Valor total: ").append(formatMoney(event.valorTotal())).append("\n");
        }
        if (hasText(event.formaPagamento())) {
            sb.append("Forma de pagamento: ").append(event.formaPagamento()).append("\n");
        }
        if (hasText(event.detalhePagamento())) {
            sb.append(event.detalhePagamento()).append("\n");
        }
        sb.append("\nAcompanhe em: ").append(baseUrl).append("/meus-pedidos/").append(event.pedidoId()).append("\n");
        return sb.toString();
    }

    private void appendResumoLinha(StringBuilder body, String label, BigDecimal valor) {
        if (valor == null) {
            return;
        }
        body.append("<div style=\"display:flex;justify-content:space-between;margin-bottom:4px;color:#4b5563;\">")
                .append("<span>").append(label).append("</span>")
                .append("<span>").append(formatMoney(valor)).append("</span>")
                .append("</div>");
    }

    private String normalizedFrontendUrl() {
        if (frontendUrl == null || frontendUrl.isBlank()) {
            return "http://localhost:4200";
        }
        return frontendUrl.endsWith("/") ? frontendUrl.substring(0, frontendUrl.length() - 1) : frontendUrl;
    }

    private String formatMoney(BigDecimal valor) {
        BigDecimal safe = valor != null ? valor : BigDecimal.ZERO;
        return NumberFormat.getCurrencyInstance(PT_BR).format(safe);
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private String escapeHtml(String input) {
        if (input == null) {
            return "";
        }
        return input
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
