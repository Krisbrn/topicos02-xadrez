package br.unitins.tp1.xadrez.e.comerce.exception.db;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class ConstraintMessageRegistryTest {

    private ConstraintMessageRegistry registry;

    @BeforeEach
    void setUp() {
        registry = new ConstraintMessageRegistry();
    }

    @Test
    void shouldResolveExactPostgresConstraintName() {
        var feedback = registry.resolve("uk_usuario_cpf").orElseThrow();

        assertEquals("cpf", feedback.field());
        assertEquals("Este CPF já está vinculado a outra conta.", feedback.message());
    }

    @Test
    void shouldResolveSchemaQualifiedAndQuotedConstraintName() {
        var feedback = registry.resolve("\"public\".\"UK_CUPOM_CODIGO\"").orElseThrow();

        assertEquals("codigo", feedback.field());
        assertEquals("Já existe um cupom cadastrado com este código.", feedback.message());
    }

    @Test
    void shouldResolveH2IndexedConstraintNameBySubstring() {
        var feedback = registry.resolve("uk_cupom_codigo_index_4").orElseThrow();

        assertEquals("codigo", feedback.field());
        assertEquals("Já existe um cupom cadastrado com este código.", feedback.message());
    }

    @Test
    void shouldResolveForeignKeyConstraintWithoutField() {
        var feedback = registry.resolve("fk_pedido_usuario").orElseThrow();

        assertNull(feedback.field());
        assertTrue(feedback.message().contains("pedidos vinculados"));
    }

    @Test
    void shouldReturnEmptyForUnknownOrBlankConstraint() {
        assertEquals(Optional.empty(), registry.resolve(null));
        assertEquals(Optional.empty(), registry.resolve("   "));
        assertEquals(Optional.empty(), registry.resolve("uk_desconhecida_xyz"));
    }
}
