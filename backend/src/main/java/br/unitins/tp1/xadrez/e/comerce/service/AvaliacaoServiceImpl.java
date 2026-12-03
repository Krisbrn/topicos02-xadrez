package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.resteasy.reactive.multipart.FileUpload;

import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoAdminResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoElegibilidadeResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoPaginaResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoResumoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoUpdateDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.DistribuicaoNotaDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.AvaliacaoMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Avaliacao;
import br.unitins.tp1.xadrez.e.comerce.model.AvaliacaoImagem;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.repository.AvaliacaoImagemRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.AvaliacaoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.AvaliacaoRepository.JogoAvaliacaoStats;
import br.unitins.tp1.xadrez.e.comerce.repository.JogoXadrezRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoItemRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.UsuarioRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.Validator;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;

@ApplicationScoped
public class AvaliacaoServiceImpl implements AvaliacaoService {

    private static final List<PedidoStatus> STATUS_ELEGIVEIS = List.of(PedidoStatus.ENTREGUE);
    private static final int MAX_PAGE_SIZE = 50;

    @Inject
    AvaliacaoRepository avaliacaoRepository;

    @Inject
    AvaliacaoImagemRepository imagemRepository;

    @Inject
    JogoXadrezRepository jogoXadrezRepository;

    @Inject
    UsuarioRepository usuarioRepository;

    @Inject
    PedidoItemRepository pedidoItemRepository;

    @Inject
    StorageService storageService;

    @Inject
    Validator validator;

    @ConfigProperty(name = "app.avaliacao.max-imagens", defaultValue = "5")
    int maxImagens;

    @Override
    public AvaliacaoResumoResponseDTO obterResumo(Long jogoId) {
        garantirJogoExistente(jogoId);

        Map<Integer, Long> contagemPorNota = avaliacaoRepository.countDistribuicaoByJogo(jogoId);
        long total = 0L;
        long somaNotas = 0L;
        for (int estrela = 5; estrela >= 1; estrela--) {
            long qtd = contagemPorNota.getOrDefault(estrela, 0L);
            total += qtd;
            somaNotas += qtd * estrela;
        }

        double media = total == 0 ? 0.0 : Math.round(((double) somaNotas / total) * 10.0) / 10.0;
        long totalComFotos = avaliacaoRepository.countComFotosByJogo(jogoId);

        List<DistribuicaoNotaDTO> distribuicao = new ArrayList<>(5);
        for (int estrela = 5; estrela >= 1; estrela--) {
            long qtd = contagemPorNota.getOrDefault(estrela, 0L);
            double pct = total == 0 ? 0.0 : Math.round(((double) qtd * 100.0 / total) * 10.0) / 10.0;
            distribuicao.add(new DistribuicaoNotaDTO(estrela, qtd, pct));
        }

        return new AvaliacaoResumoResponseDTO(jogoId, media, total, totalComFotos, distribuicao);
    }

    @Override
    public AvaliacaoPaginaResponseDTO<AvaliacaoResponseDTO> listarPorJogo(
            Long jogoId,
            Integer nota,
            Boolean comFotos,
            String ordenarPor,
            int page,
            int size) {
        garantirJogoExistente(jogoId);

        if (nota != null && (nota < 1 || nota > 5)) {
            throw new BadRequestException("Filtro de nota deve estar entre 1 e 5 estrelas.");
        }

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);

        long totalElements = avaliacaoRepository.countByJogo(jogoId, nota, comFotos);
        List<AvaliacaoResponseDTO> items = avaliacaoRepository
                .findPageByJogo(jogoId, nota, comFotos, ordenarPor, safePage, safeSize)
                .stream()
                .map(AvaliacaoMapper::toResponseDTO)
                .toList();

        int totalPages = totalElements == 0 ? 0 : (int) Math.ceil((double) totalElements / safeSize);
        return new AvaliacaoPaginaResponseDTO<>(items, totalElements, safePage, safeSize, totalPages);
    }

    @Override
    public StorageObject downloadImagem(Long imagemId) {
        AvaliacaoImagem imagem = imagemRepository.findPublicById(imagemId);
        if (imagem == null || imagem.getImageKey() == null || imagem.getImageKey().isBlank()) {
            throw new NotFoundException("Imagem de avaliação não encontrada.");
        }
        return storageService.download(imagem.getImageKey());
    }

    @Override
    public Map<Long, JogoAvaliacaoStats> obterEstatisticasPorJogos(Collection<Long> jogoIds) {
        return avaliacaoRepository.statsByJogoIds(jogoIds);
    }

    @Override
    public AvaliacaoElegibilidadeResponseDTO verificarElegibilidade(Long usuarioId, Long jogoId) {
        garantirJogoExistente(jogoId);

        Avaliacao existente = avaliacaoRepository.findByUsuarioAndJogo(usuarioId, jogoId);
        if (existente != null) {
            if (!existente.isAcessivelFrontend()) {
                return new AvaliacaoElegibilidadeResponseDTO(
                        jogoId,
                        false,
                        true,
                        "Sua avaliação anterior para este produto foi removida pela moderação.",
                        existente.getPedido() != null ? existente.getPedido().getId() : null,
                        null);
            }
            return new AvaliacaoElegibilidadeResponseDTO(
                    jogoId,
                    false,
                    true,
                    "Você já avaliou este produto. Você pode editar ou excluir sua avaliação.",
                    existente.getPedido() != null ? existente.getPedido().getId() : null,
                    AvaliacaoMapper.toResponseDTO(existente));
        }

        Pedido pedidoElegivel = pedidoItemRepository.findPedidoMaisRecenteElegivel(usuarioId, jogoId, STATUS_ELEGIVEIS);
        if (pedidoElegivel == null) {
            return new AvaliacaoElegibilidadeResponseDTO(
                    jogoId,
                    false,
                    false,
                    "Apenas clientes com pedido entregue deste produto podem enviar uma avaliação.",
                    null,
                    null);
        }

        return new AvaliacaoElegibilidadeResponseDTO(
                jogoId,
                true,
                false,
                "Compra verificada! Você pode avaliar este produto.",
                pedidoElegivel.getId(),
                null);
    }

    @Override
    public List<AvaliacaoResponseDTO> listarMinhasAvaliacoes(Long usuarioId) {
        return avaliacaoRepository.findAtivasByUsuario(usuarioId)
                .stream()
                .map(AvaliacaoMapper::toResponseDTO)
                .toList();
    }

    @Override
    @Transactional
    public AvaliacaoResponseDTO criar(Long usuarioId, AvaliacaoRequestDTO dto, List<FileUpload> imagens) {
        validarDto(dto);

        Usuario usuario = usuarioRepository.findById(usuarioId);
        if (usuario == null) {
            throw new NotFoundException("Usuário não encontrado.");
        }

        JogoXadrez jogo = garantirJogoExistente(dto.jogoId());

        Avaliacao existente = avaliacaoRepository.findByUsuarioAndJogo(usuarioId, jogo.getId());
        if (existente != null) {
            throw new WebApplicationException("Você já avaliou este produto.", Response.Status.CONFLICT);
        }

        Pedido pedidoElegivel = pedidoItemRepository.findPedidoMaisRecenteElegivel(usuarioId, jogo.getId(), STATUS_ELEGIVEIS);
        if (pedidoElegivel == null) {
            throw new WebApplicationException(
                    "Somente clientes com pedido entregue deste produto podem avaliá-lo.",
                    Response.Status.FORBIDDEN);
        }

        List<FileUpload> arquivosValidos = sanitizarListaArquivos(imagens);
        if (arquivosValidos.size() > maxImagens) {
            throw new BadRequestException("É permitido enviar no máximo " + maxImagens + " imagens por avaliação.");
        }

        List<String> mimesValidados = new ArrayList<>(arquivosValidos.size());
        for (FileUpload file : arquivosValidos) {
            mimesValidados.add(storageService.validateReviewImage(file));
        }

        Avaliacao avaliacao = new Avaliacao();
        avaliacao.setJogo(jogo);
        avaliacao.setUsuario(usuario);
        avaliacao.setPedido(pedidoElegivel);
        avaliacao.setNota(dto.nota());
        avaliacao.setTitulo(normalizarTextoOpcional(dto.titulo()));
        avaliacao.setComentario(normalizarTextoOpcional(dto.comentario()));
        avaliacao.setCompraVerificada(true);

        avaliacaoRepository.persist(avaliacao);
        avaliacaoRepository.flush();

        List<String> uploadedKeys = new ArrayList<>();
        try {
            for (int i = 0; i < arquivosValidos.size(); i++) {
                FileUpload file = arquivosValidos.get(i);
                String key = storageService.uploadReviewImage(avaliacao.getId(), file);
                uploadedKeys.add(key);

                AvaliacaoImagem img = new AvaliacaoImagem();
                img.setAvaliacao(avaliacao);
                img.setImageKey(key);
                img.setContentType(mimesValidados.get(i));
                img.setTamanhoBytes(file.size());
                img.setOrdem(i);

                imagemRepository.persist(img);
                avaliacao.getImagens().add(img);
            }
            imagemRepository.flush();
            return AvaliacaoMapper.toResponseDTO(avaliacao);
        } catch (RuntimeException ex) {
            limparChavesS3(uploadedKeys);
            throw ex;
        }
    }

    @Override
    @Transactional
    public AvaliacaoResponseDTO atualizar(
            Long usuarioId,
            Long avaliacaoId,
            AvaliacaoUpdateDTO dto,
            List<FileUpload> novasImagens) {
        validarDto(dto);

        Avaliacao avaliacao = avaliacaoRepository.findByIdWithDetails(avaliacaoId);
        if (avaliacao == null || !avaliacao.isAcessivelFrontend()) {
            throw new NotFoundException("Avaliação não encontrada.");
        }

        if (avaliacao.getUsuario() == null || !avaliacao.getUsuario().getId().equals(usuarioId)) {
            throw new WebApplicationException("Você não tem permissão para alterar esta avaliação.", Response.Status.FORBIDDEN);
        }

        Set<Long> idsParaRemover = dto.removerImagemIds() == null
                ? Set.of()
                : new HashSet<>(dto.removerImagemIds());

        List<AvaliacaoImagem> imagensAtuais = new ArrayList<>(avaliacao.getImagens());
        List<AvaliacaoImagem> imagensARemover = imagensAtuais.stream()
                .filter(img -> idsParaRemover.contains(img.getId()))
                .toList();

        List<FileUpload> arquivosNovos = sanitizarListaArquivos(novasImagens);
        int totalFinal = (imagensAtuais.size() - imagensARemover.size()) + arquivosNovos.size();
        if (totalFinal > maxImagens) {
            throw new BadRequestException("Cada avaliação pode conter no máximo " + maxImagens + " imagens.");
        }

        List<String> mimesNovos = new ArrayList<>(arquivosNovos.size());
        for (FileUpload file : arquivosNovos) {
            mimesNovos.add(storageService.validateReviewImage(file));
        }

        avaliacao.setNota(dto.nota());
        avaliacao.setTitulo(normalizarTextoOpcional(dto.titulo()));
        avaliacao.setComentario(normalizarTextoOpcional(dto.comentario()));

        List<String> chavesAntigasParaRemover = imagensARemover.stream()
                .map(AvaliacaoImagem::getImageKey)
                .toList();

        for (AvaliacaoImagem img : imagensARemover) {
            avaliacao.getImagens().remove(img);
            imagemRepository.delete(img);
        }

        List<String> chavesNovasEnviadas = new ArrayList<>();
        try {
            int ordemBase = 0;
            for (AvaliacaoImagem restante : avaliacao.getImagens()) {
                restante.setOrdem(ordemBase++);
            }

            for (int i = 0; i < arquivosNovos.size(); i++) {
                FileUpload file = arquivosNovos.get(i);
                String key = storageService.uploadReviewImage(avaliacao.getId(), file);
                chavesNovasEnviadas.add(key);

                AvaliacaoImagem nova = new AvaliacaoImagem();
                nova.setAvaliacao(avaliacao);
                nova.setImageKey(key);
                nova.setContentType(mimesNovos.get(i));
                nova.setTamanhoBytes(file.size());
                nova.setOrdem(ordemBase++);

                imagemRepository.persist(nova);
                avaliacao.getImagens().add(nova);
            }

            avaliacaoRepository.flush();
            limparChavesS3(chavesAntigasParaRemover);
            return AvaliacaoMapper.toResponseDTO(avaliacao);
        } catch (RuntimeException ex) {
            limparChavesS3(chavesNovasEnviadas);
            throw ex;
        }
    }

    @Override
    @Transactional
    public void excluirMinhaAvaliacao(Long usuarioId, Long avaliacaoId) {
        Avaliacao avaliacao = avaliacaoRepository.findByIdWithDetails(avaliacaoId);
        if (avaliacao == null || !avaliacao.isAcessivelFrontend()) {
            throw new NotFoundException("Avaliação não encontrada.");
        }

        if (avaliacao.getUsuario() == null || !avaliacao.getUsuario().getId().equals(usuarioId)) {
            throw new WebApplicationException("Você não tem permissão para excluir esta avaliação.", Response.Status.FORBIDDEN);
        }

        List<String> chaves = avaliacao.getImagens().stream()
                .map(AvaliacaoImagem::getImageKey)
                .toList();

        avaliacaoRepository.delete(avaliacao);
        avaliacaoRepository.flush();
        limparChavesS3(chaves);
    }

    @Override
    public AvaliacaoPaginaResponseDTO<AvaliacaoAdminResponseDTO> listarAdmin(
            Long jogoId,
            Integer nota,
            Boolean apenasAtivas,
            int page,
            int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);

        long totalElements = avaliacaoRepository.countAdmin(jogoId, nota, apenasAtivas);
        List<AvaliacaoAdminResponseDTO> items = avaliacaoRepository
                .findPageAdmin(jogoId, nota, apenasAtivas, safePage, safeSize)
                .stream()
                .map(AvaliacaoMapper::toAdminResponseDTO)
                .toList();

        int totalPages = totalElements == 0 ? 0 : (int) Math.ceil((double) totalElements / safeSize);
        return new AvaliacaoPaginaResponseDTO<>(items, totalElements, safePage, safeSize, totalPages);
    }

    @Override
    @Transactional
    public void moderarAdmin(Long avaliacaoId) {
        Avaliacao avaliacao = avaliacaoRepository.findByIdWithDetails(avaliacaoId);
        if (avaliacao == null) {
            throw new NotFoundException("Avaliação não encontrada.");
        }

        List<String> chaves = avaliacao.getImagens().stream()
                .map(AvaliacaoImagem::getImageKey)
                .toList();

        for (AvaliacaoImagem img : new ArrayList<>(avaliacao.getImagens())) {
            avaliacao.getImagens().remove(img);
            imagemRepository.delete(img);
        }

        avaliacao.softDelete();
        avaliacaoRepository.flush();
        limparChavesS3(chaves);
    }

    private JogoXadrez garantirJogoExistente(Long jogoId) {
        if (jogoId == null) {
            throw new BadRequestException("Identificador do produto é obrigatório.");
        }
        JogoXadrez jogo = jogoXadrezRepository.findAcessivelById(jogoId);
        if (jogo == null) {
            throw new NotFoundException("Jogo Completo não encontrado.");
        }
        return jogo;
    }

    private <T> void validarDto(T dto) {
        if (dto == null) {
            throw new BadRequestException("Dados da avaliação são obrigatórios.");
        }
        Set<ConstraintViolation<T>> violations = validator.validate(dto);
        if (!violations.isEmpty()) {
            throw new ConstraintViolationException(violations);
        }
    }

    private List<FileUpload> sanitizarListaArquivos(List<FileUpload> files) {
        if (files == null || files.isEmpty()) {
            return List.of();
        }
        return files.stream()
                .filter(f -> f != null)
                .toList();
    }

    private String normalizarTextoOpcional(String valor) {
        if (valor == null) {
            return null;
        }
        String trimmed = valor.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private void limparChavesS3(List<String> keys) {
        for (String key : keys) {
            storageService.delete(key);
        }
    }
}
