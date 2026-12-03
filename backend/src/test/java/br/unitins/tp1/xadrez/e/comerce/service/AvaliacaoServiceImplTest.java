package br.unitins.tp1.xadrez.e.comerce.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.jboss.resteasy.reactive.multipart.FileUpload;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoElegibilidadeResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoResumoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Avaliacao;
import br.unitins.tp1.xadrez.e.comerce.model.AvaliacaoImagem;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.repository.AvaliacaoImagemRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.AvaliacaoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.JogoXadrezRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoItemRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.UsuarioRepository;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.WebApplicationException;

class AvaliacaoServiceImplTest {

    private AvaliacaoServiceImpl service;
    private AvaliacaoRepository avaliacaoRepository;
    private AvaliacaoImagemRepository imagemRepository;
    private JogoXadrezRepository jogoXadrezRepository;
    private UsuarioRepository usuarioRepository;
    private PedidoItemRepository pedidoItemRepository;
    private StorageService storageService;
    private Validator validator;

    @BeforeEach
    void setUp() {
        avaliacaoRepository = mock(AvaliacaoRepository.class);
        imagemRepository = mock(AvaliacaoImagemRepository.class);
        jogoXadrezRepository = mock(JogoXadrezRepository.class);
        usuarioRepository = mock(UsuarioRepository.class);
        pedidoItemRepository = mock(PedidoItemRepository.class);
        storageService = mock(StorageService.class);
        validator = Validation.buildDefaultValidatorFactory().getValidator();

        service = new AvaliacaoServiceImpl();
        service.avaliacaoRepository = avaliacaoRepository;
        service.imagemRepository = imagemRepository;
        service.jogoXadrezRepository = jogoXadrezRepository;
        service.usuarioRepository = usuarioRepository;
        service.pedidoItemRepository = pedidoItemRepository;
        service.storageService = storageService;
        service.validator = validator;
        service.maxImagens = 5;
    }

    @Test
    void shouldCalculateResumoAndDistributionProperly() {
        JogoXadrez jogo = buildJogo(10L);
        when(jogoXadrezRepository.findAcessivelById(10L)).thenReturn(jogo);
        when(avaliacaoRepository.countDistribuicaoByJogo(10L)).thenReturn(Map.of(5, 3L, 4, 1L, 1, 1L));
        when(avaliacaoRepository.countComFotosByJogo(10L)).thenReturn(2L);

        AvaliacaoResumoResponseDTO resumo = service.obterResumo(10L);

        assertEquals(10L, resumo.jogoId());
        assertEquals(5L, resumo.totalAvaliacoes());
        assertEquals(2L, resumo.totalComFotos());
        assertEquals(4.0, resumo.mediaEstrelas());
        assertEquals(5, resumo.distribuicao().size());
        assertEquals(5, resumo.distribuicao().get(0).nota());
        assertEquals(3L, resumo.distribuicao().get(0).quantidade());
        assertEquals(60.0, resumo.distribuicao().get(0).percentual());
    }

    @Test
    void shouldRejectReviewWhenUserHasNoDeliveredOrder() {
        Usuario usuario = buildUsuario(1L, "Samuel Silva");
        JogoXadrez jogo = buildJogo(10L);
        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        when(jogoXadrezRepository.findAcessivelById(10L)).thenReturn(jogo);
        when(avaliacaoRepository.findByUsuarioAndJogo(1L, 10L)).thenReturn(null);
        when(pedidoItemRepository.findPedidoMaisRecenteElegivel(1L, 10L, List.of(PedidoStatus.ENTREGUE)))
                .thenReturn(null);

        AvaliacaoRequestDTO dto = new AvaliacaoRequestDTO(10L, 5, "Excelente", "Muito bom");

        WebApplicationException ex = assertThrows(WebApplicationException.class,
                () -> service.criar(1L, dto, List.of()));
        assertEquals(403, ex.getResponse().getStatus());
        verify(avaliacaoRepository, never()).persist(any(Avaliacao.class));
    }

    @Test
    void shouldRejectDuplicateReviewWithConflict() {
        Usuario usuario = buildUsuario(1L, "Samuel Silva");
        JogoXadrez jogo = buildJogo(10L);
        Avaliacao existente = new Avaliacao();
        existente.setId(99L);
        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        when(jogoXadrezRepository.findAcessivelById(10L)).thenReturn(jogo);
        when(avaliacaoRepository.findByUsuarioAndJogo(1L, 10L)).thenReturn(existente);

        AvaliacaoRequestDTO dto = new AvaliacaoRequestDTO(10L, 4, "Bom", null);

        WebApplicationException ex = assertThrows(WebApplicationException.class,
                () -> service.criar(1L, dto, List.of()));
        assertEquals(409, ex.getResponse().getStatus());
    }

    @Test
    void shouldRejectInvalidRatingWithConstraintViolation() {
        AvaliacaoRequestDTO dto = new AvaliacaoRequestDTO(10L, 6, "Nota inválida", null);
        assertThrows(ConstraintViolationException.class, () -> service.criar(1L, dto, List.of()));
    }

    @Test
    void shouldRejectMoreThanMaxImages() {
        Usuario usuario = buildUsuario(1L, "Samuel Silva");
        JogoXadrez jogo = buildJogo(10L);
        Pedido pedido = buildPedido(50L, usuario, PedidoStatus.ENTREGUE);
        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        when(jogoXadrezRepository.findAcessivelById(10L)).thenReturn(jogo);
        when(avaliacaoRepository.findByUsuarioAndJogo(1L, 10L)).thenReturn(null);
        when(pedidoItemRepository.findPedidoMaisRecenteElegivel(1L, 10L, List.of(PedidoStatus.ENTREGUE)))
                .thenReturn(pedido);

        List<FileUpload> sixFiles = new ArrayList<>();
        for (int i = 0; i < 6; i++) {
            sixFiles.add(mock(FileUpload.class));
        }

        AvaliacaoRequestDTO dto = new AvaliacaoRequestDTO(10L, 5, "Ótimo", "Gostei");
        assertThrows(BadRequestException.class, () -> service.criar(1L, dto, sixFiles));
    }

    @Test
    void shouldCreateVerifiedReviewWithImagesAndRollbackS3OnFailure() {
        Usuario usuario = buildUsuario(1L, "Samuel Silva");
        JogoXadrez jogo = buildJogo(10L);
        Pedido pedido = buildPedido(50L, usuario, PedidoStatus.ENTREGUE);
        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        when(jogoXadrezRepository.findAcessivelById(10L)).thenReturn(jogo);
        when(avaliacaoRepository.findByUsuarioAndJogo(1L, 10L)).thenReturn(null);
        when(pedidoItemRepository.findPedidoMaisRecenteElegivel(1L, 10L, List.of(PedidoStatus.ENTREGUE)))
                .thenReturn(pedido);

        doAnswer(inv -> {
            Avaliacao a = inv.getArgument(0);
            a.setId(77L);
            return null;
        }).when(avaliacaoRepository).persist(any(Avaliacao.class));

        FileUpload f1 = mock(FileUpload.class);
        when(f1.uploadedFile()).thenReturn(Path.of("/tmp/foto1.png"));
        when(f1.size()).thenReturn(1024L);
        when(storageService.validateReviewImage(f1)).thenReturn("image/png");
        when(storageService.uploadReviewImage(eq(77L), eq(f1))).thenReturn("reviews/avaliacoes/77/abc.png");

        doThrow(new RuntimeException("DB fail")).when(imagemRepository).flush();

        AvaliacaoRequestDTO dto = new AvaliacaoRequestDTO(10L, 5, "Perfeito", "Acabamento excelente");
        assertThrows(RuntimeException.class, () -> service.criar(1L, dto, List.of(f1)));
        verify(storageService).delete("reviews/avaliacoes/77/abc.png");
    }

    @Test
    void shouldCreateVerifiedReviewSuccessfully() {
        Usuario usuario = buildUsuario(1L, "Samuel Silva");
        JogoXadrez jogo = buildJogo(10L);
        Pedido pedido = buildPedido(50L, usuario, PedidoStatus.ENTREGUE);
        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        when(jogoXadrezRepository.findAcessivelById(10L)).thenReturn(jogo);
        when(avaliacaoRepository.findByUsuarioAndJogo(1L, 10L)).thenReturn(null);
        when(pedidoItemRepository.findPedidoMaisRecenteElegivel(1L, 10L, List.of(PedidoStatus.ENTREGUE)))
                .thenReturn(pedido);

        doAnswer(inv -> {
            Avaliacao a = inv.getArgument(0);
            a.setId(88L);
            return null;
        }).when(avaliacaoRepository).persist(any(Avaliacao.class));

        doAnswer(inv -> {
            AvaliacaoImagem img = inv.getArgument(0);
            img.setId(301L);
            return null;
        }).when(imagemRepository).persist(any(AvaliacaoImagem.class));

        FileUpload f1 = mock(FileUpload.class);
        when(f1.uploadedFile()).thenReturn(Path.of("/tmp/foto1.webp"));
        when(f1.size()).thenReturn(2048L);
        when(storageService.validateReviewImage(f1)).thenReturn("image/webp");
        when(storageService.uploadReviewImage(eq(88L), eq(f1))).thenReturn("reviews/avaliacoes/88/img.webp");

        AvaliacaoRequestDTO dto = new AvaliacaoRequestDTO(10L, 5, "Incrível", "Peças pesadas");
        AvaliacaoResponseDTO created = service.criar(1L, dto, List.of(f1));

        assertNotNull(created);
        assertEquals(88L, created.id());
        assertEquals("Samuel S.", created.autorNome());
        assertTrue(created.compraVerificada());
        assertEquals(1, created.imagens().size());
        assertEquals("/cliente/avaliacoes/imagens/301", created.imagens().get(0).url());
    }

    @Test
    void shouldCheckEligibilityCorrectly() {
        JogoXadrez jogo = buildJogo(10L);
        Usuario usuario = buildUsuario(1L, "Maria Oliveira");
        Pedido pedido = buildPedido(60L, usuario, PedidoStatus.ENTREGUE);
        when(jogoXadrezRepository.findAcessivelById(10L)).thenReturn(jogo);
        when(avaliacaoRepository.findByUsuarioAndJogo(1L, 10L)).thenReturn(null);
        when(pedidoItemRepository.findPedidoMaisRecenteElegivel(1L, 10L, List.of(PedidoStatus.ENTREGUE)))
                .thenReturn(pedido);

        AvaliacaoElegibilidadeResponseDTO resp = service.verificarElegibilidade(1L, 10L);
        assertTrue(resp.podeAvaliar());
        assertFalse(resp.jaAvaliou());
        assertEquals(60L, resp.pedidoElegivelId());
    }

    private Usuario buildUsuario(Long id, String nome) {
        Usuario u = new Usuario();
        u.setId(id);
        u.setNome(nome);
        u.setEmail("user" + id + "@mail.com");
        return u;
    }

    private JogoXadrez buildJogo(Long id) {
        JogoXadrez j = new JogoXadrez();
        j.setId(id);
        j.setNome("Jogo Staunton " + id);
        return j;
    }

    private Pedido buildPedido(Long id, Usuario usuario, PedidoStatus status) {
        Pedido p = new Pedido();
        p.setId(id);
        p.setUsuario(usuario);
        p.setStatus(status);
        return p;
    }
}
