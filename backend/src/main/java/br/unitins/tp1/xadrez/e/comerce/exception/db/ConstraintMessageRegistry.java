package br.unitins.tp1.xadrez.e.comerce.exception.db;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class ConstraintMessageRegistry {

    public record ConstraintFeedback(String field, String message) {
    }

    private static final Map<String, ConstraintFeedback> MESSAGES = Map.ofEntries(
            // Constraints UNIQUE
            Map.entry("uk_usuario_email", new ConstraintFeedback("email", "Já existe um usuário cadastrado com este e-mail.")),
            Map.entry("uk_usuario_cpf", new ConstraintFeedback("cpf", "Este CPF já está vinculado a outra conta.")),
            Map.entry("uk_usuario_keycloak_id", new ConstraintFeedback(null, "Esta conta já está vinculada no sistema.")),
            Map.entry("uk_cliente_cpf", new ConstraintFeedback("cpf", "Já existe um cliente cadastrado com este CPF.")),
            Map.entry("uk_cupom_codigo", new ConstraintFeedback("codigo", "Já existe um cupom cadastrado com este código.")),
            Map.entry("uk_tema_nome", new ConstraintFeedback("nome", "Já existe um tema cadastrado com este nome.")),
            Map.entry("uk_tema_slug", new ConstraintFeedback("slug", "Já existe um tema cadastrado com este slug.")),
            Map.entry("uk_pagamento_pedido", new ConstraintFeedback(null, "Já existe um pagamento registrado para este pedido.")),
            Map.entry("uk_lista_desejos_usuario", new ConstraintFeedback(null, "A lista de desejos deste usuário já foi criada.")),
            Map.entry("uk_avaliacao_usuario_jogo", new ConstraintFeedback(null, "Você já avaliou este produto.")),
            Map.entry("uk_avaliacao_imagem_key", new ConstraintFeedback(null, "Esta imagem de avaliação já foi registrada.")),

            // Constraints FOREIGN KEY
            Map.entry("fk_pedido_usuario", new ConstraintFeedback(null, "Não é possível excluir o usuário pois existem pedidos vinculados a ele.")),
            Map.entry("fk_endereco_usuario", new ConstraintFeedback(null, "Não é possível excluir o usuário pois existem endereços vinculados a ele.")),
            Map.entry("fk_lista_desejos_usuario", new ConstraintFeedback(null, "Não é possível excluir o usuário pois existe uma lista de desejos vinculada a ele.")),
            Map.entry("fk_pedido_item_pedido", new ConstraintFeedback(null, "Não é possível excluir o pedido pois ele possui itens associados.")),
            Map.entry("fk_pagamento_pedido", new ConstraintFeedback(null, "Não é possível excluir o pedido pois ele possui pagamento registrado.")),
            Map.entry("fk_avaliacao_jogo", new ConstraintFeedback(null, "Não é possível excluir o jogo pois existem avaliações vinculadas a ele.")),
            Map.entry("fk_avaliacao_usuario", new ConstraintFeedback(null, "Não é possível excluir o usuário pois existem avaliações vinculadas a ele.")),
            Map.entry("fk_avaliacao_pedido", new ConstraintFeedback(null, "Não é possível excluir o pedido pois existem avaliações vinculadas a ele.")),
            Map.entry("fk_avaliacao_imagem_avaliacao", new ConstraintFeedback(null, "Não é possível excluir a avaliação pois existem imagens vinculadas a ela."))
    );

    private static final List<Map.Entry<String, ConstraintFeedback>> ORDERED_ENTRIES = MESSAGES.entrySet().stream()
            .sorted(Comparator.comparingInt((Map.Entry<String, ConstraintFeedback> e) -> e.getKey().length()).reversed())
            .toList();

    public Optional<ConstraintFeedback> resolve(String constraintName) {
        if (constraintName == null || constraintName.isBlank()) {
            return Optional.empty();
        }
        String normalized = normalize(constraintName);
        ConstraintFeedback exact = MESSAGES.get(normalized);
        if (exact != null) {
            return Optional.of(exact);
        }
        return ORDERED_ENTRIES.stream()
                .filter(entry -> normalized.contains(entry.getKey()))
                .map(Map.Entry::getValue)
                .findFirst();
    }

    private String normalize(String raw) {
        String clean = raw.replace("\"", "").trim().toLowerCase(Locale.ROOT);
        int dotIdx = clean.lastIndexOf('.');
        return dotIdx >= 0 ? clean.substring(dotIdx + 1) : clean;
    }
}
