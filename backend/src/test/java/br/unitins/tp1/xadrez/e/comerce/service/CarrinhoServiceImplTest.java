package br.unitins.tp1.xadrez.e.comerce.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import br.unitins.tp1.xadrez.e.comerce.DTO.CarrinhoItemRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CarrinhoItemUpdateDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CarrinhoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.model.CarrinhoEntry;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.Tema;
import br.unitins.tp1.xadrez.e.comerce.repository.CarrinhoStore;
import br.unitins.tp1.xadrez.e.comerce.repository.JogoXadrezRepository;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import jakarta.inject.Inject;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.NotFoundException;

@QuarkusTest
@TestSecurity(user = "kc-user-123", roles = { "CLIENTE" })
class CarrinhoServiceImplTest {

    private static final String USER_KEY = "kc-user-123";
    private static final Duration TTL_30_DAYS = Duration.ofDays(30);

    @Inject
    CarrinhoService carrinhoService;

    @InjectMock
    CarrinhoStore carrinhoStore;

    @InjectMock
    JogoXadrezRepository jogoXadrezRepository;

    @BeforeEach
    void setUp() {
        reset(carrinhoStore, jogoXadrezRepository);
    }

    @Test
    void shouldReturnEmptyCartWhenNoItemsInStore() {
        when(carrinhoStore.findAll(USER_KEY)).thenReturn(Map.of());

        CarrinhoResponseDTO response = carrinhoService.obterMeuCarrinho();

        assertTrue(response.itens().isEmpty());
        assertEquals(0, response.totalItensDistintos());
        assertEquals(0, response.totalQuantidade());
        assertEquals(new BigDecimal("0.00"), response.subtotal());
        assertFalse(response.temIndisponiveis());
        assertNull(response.expiraEmSegundos());
        verify(carrinhoStore, never()).touch(any(), any());
    }

    @Test
    void shouldAddNewItemAndPersistWith30DaysTtl() {
        JogoXadrez jogo = buildJogo(1L, "Jogo Clássico", 449.90, 10, true);
        Instant now = Instant.now();

        when(jogoXadrezRepository.findAcessivelById(1L)).thenReturn(jogo);
        when(carrinhoStore.findItem(USER_KEY, 1L)).thenReturn(null);
        when(carrinhoStore.findAll(USER_KEY)).thenReturn(Map.of(1L, new CarrinhoEntry(2, now)));
        when(jogoXadrezRepository.findByIds(anyCollection())).thenReturn(List.of(jogo));
        when(carrinhoStore.getTtlSeconds(USER_KEY)).thenReturn(2592000L);

        CarrinhoResponseDTO response = carrinhoService.adicionarItem(new CarrinhoItemRequestDTO(1L, 2));

        ArgumentCaptor<CarrinhoEntry> captor = ArgumentCaptor.forClass(CarrinhoEntry.class);
        verify(carrinhoStore).putItem(eq(USER_KEY), eq(1L), captor.capture(), eq(TTL_30_DAYS));
        assertEquals(2, captor.getValue().quantidade());
        assertNotNull(captor.getValue().adicionadoEm());

        assertEquals(1, response.totalItensDistintos());
        assertEquals(2, response.totalQuantidade());
        assertEquals(new BigDecimal("899.80"), response.subtotal());
        assertEquals(2592000L, response.expiraEmSegundos());
        assertFalse(response.temIndisponiveis());
    }

    @Test
    void shouldIncrementQuantityPreservingOriginalAddedAt() {
        JogoXadrez jogo = buildJogo(1L, "Jogo Clássico", 100.00, 5, true);
        Instant originalAddedAt = Instant.parse("2026-11-01T10:00:00Z");

        when(jogoXadrezRepository.findAcessivelById(1L)).thenReturn(jogo);
        when(carrinhoStore.findItem(USER_KEY, 1L)).thenReturn(new CarrinhoEntry(2, originalAddedAt));
        when(carrinhoStore.findAll(USER_KEY)).thenReturn(Map.of(1L, new CarrinhoEntry(4, originalAddedAt)));
        when(jogoXadrezRepository.findByIds(anyCollection())).thenReturn(List.of(jogo));
        when(carrinhoStore.getTtlSeconds(USER_KEY)).thenReturn(2592000L);

        CarrinhoResponseDTO response = carrinhoService.adicionarItem(new CarrinhoItemRequestDTO(1L, 2));

        ArgumentCaptor<CarrinhoEntry> captor = ArgumentCaptor.forClass(CarrinhoEntry.class);
        verify(carrinhoStore).putItem(eq(USER_KEY), eq(1L), captor.capture(), eq(TTL_30_DAYS));
        assertEquals(4, captor.getValue().quantidade());
        assertEquals(originalAddedAt, captor.getValue().adicionadoEm());
        assertEquals(new BigDecimal("400.00"), response.subtotal());
    }

    @Test
    void shouldRejectAddWhenExceedsAvailableStock() {
        JogoXadrez jogo = buildJogo(1L, "Jogo Premium", 899.90, 3, true);
        when(jogoXadrezRepository.findAcessivelById(1L)).thenReturn(jogo);
        when(carrinhoStore.findItem(USER_KEY, 1L)).thenReturn(new CarrinhoEntry(2, Instant.now()));

        BadRequestException ex = assertThrows(
                BadRequestException.class,
                () -> carrinhoService.adicionarItem(new CarrinhoItemRequestDTO(1L, 2)));

        assertTrue(ex.getMessage().contains("estoque disponível"));
        verify(carrinhoStore, never()).putItem(any(), any(), any(), any());
    }

    @Test
    void shouldRejectAddWhenJogoNotFoundOrOutOfStock() {
        when(jogoXadrezRepository.findAcessivelById(99L)).thenReturn(null);
        assertThrows(NotFoundException.class,
                () -> carrinhoService.adicionarItem(new CarrinhoItemRequestDTO(99L, 1)));

        JogoXadrez esgotado = buildJogo(2L, "Jogo Esgotado", 500.0, 0, true);
        when(jogoXadrezRepository.findAcessivelById(2L)).thenReturn(esgotado);
        assertThrows(BadRequestException.class,
                () -> carrinhoService.adicionarItem(new CarrinhoItemRequestDTO(2L, 1)));
    }

    @Test
    void shouldRemoveItemWhenUpdatingQuantityToZero() {
        when(carrinhoStore.findAll(USER_KEY)).thenReturn(Map.of());

        CarrinhoResponseDTO response = carrinhoService.atualizarQuantidade(1L, new CarrinhoItemUpdateDTO(0));

        verify(carrinhoStore).removeItem(USER_KEY, 1L, TTL_30_DAYS);
        assertTrue(response.itens().isEmpty());
    }

    @Test
    void shouldHydrateLivePriceFlagInsufficientStockAndRenewTtlOnRead() {
        Instant t1 = Instant.parse("2026-11-01T10:00:00Z");
        Instant t2 = Instant.parse("2026-11-01T11:00:00Z");
        Instant t3 = Instant.parse("2026-11-01T12:00:00Z");

        Map<Long, CarrinhoEntry> entries = new LinkedHashMap<>();
        entries.put(2L, new CarrinhoEntry(5, t2)); // estoque caiu para 2 -> insuficiente
        entries.put(1L, new CarrinhoEntry(1, t1)); // preço atualizado no banco
        entries.put(999L, new CarrinhoEntry(1, t3)); // órfão (não existe mais no banco)

        JogoXadrez jogo1 = buildJogo(1L, "Jogo Atualizado", 550.00, 10, true);
        JogoXadrez jogo2 = buildJogo(2L, "Jogo Estoque Baixo", 200.00, 2, true);

        when(carrinhoStore.findAll(USER_KEY)).thenReturn(entries);
        when(jogoXadrezRepository.findByIds(anyCollection())).thenReturn(List.of(jogo1, jogo2));
        when(carrinhoStore.getTtlSeconds(USER_KEY)).thenReturn(2591990L);

        CarrinhoResponseDTO response = carrinhoService.obterMeuCarrinho();

        verify(carrinhoStore).touch(USER_KEY, TTL_30_DAYS);
        verify(carrinhoStore).removeItem(USER_KEY, 999L, TTL_30_DAYS);

        assertEquals(2, response.totalItensDistintos());
        assertEquals(6, response.totalQuantidade());
        assertEquals(new BigDecimal("1550.00"), response.subtotal());
        assertTrue(response.temIndisponiveis());

        // Ordenado por adicionadoEm crescente (t1 antes de t2)
        assertEquals(1L, response.itens().get(0).jogoId());
        assertEquals(new BigDecimal("550.00"), response.itens().get(0).precoUnitario());
        assertFalse(response.itens().get(0).estoqueInsuficiente());

        assertEquals(2L, response.itens().get(1).jogoId());
        assertTrue(response.itens().get(1).estoqueInsuficiente());
        assertEquals(2, response.itens().get(1).estoqueDisponivel());
    }

    @Test
    void shouldClearCart() {
        carrinhoService.limparMeuCarrinho();
        verify(carrinhoStore).clear(USER_KEY);
    }

    private JogoXadrez buildJogo(Long id, String nome, double preco, int estoque, boolean acessivel) {
        Tema tema = new Tema();
        tema.setId(1L);
        tema.setNome("Marvel vs DC");
        tema.setSlug("marvel-vs-dc");
        tema.setCorDestaque("#d32f2f");

        JogoXadrez jogo = new JogoXadrez();
        jogo.setId(id);
        jogo.setNome(nome);
        jogo.setPreco(preco);
        jogo.setDescricao("Descrição " + nome);
        jogo.setEstoqueDisponivel(estoque);
        jogo.setAcessivelFrontend(acessivel);
        jogo.setTema(tema);
        return jogo;
    }
}
