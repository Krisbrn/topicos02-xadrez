package br.unitins.tp1.xadrez.e.comerce.service;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;

import org.jboss.resteasy.reactive.multipart.FileUpload;

import br.unitins.tp1.xadrez.e.comerce.DTO.TemaRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Tema;
import br.unitins.tp1.xadrez.e.comerce.repository.TemaRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.NotFoundException;

@ApplicationScoped
public class TemaServiceImpl implements TemaService {

    private static final String IMAGE_PREFIX = "tema";
    private static final String DEFAULT_COLOR = "#1976d2";

    @Inject
    TemaRepository repository;

    @Inject
    StorageService storageService;

    @Override
    public List<Tema> findAll(boolean incluirExcluidos) {
        return incluirExcluidos
                ? repository.findAllIncludingDeletedOrdered()
                : repository.findAcessiveisOrdered();
    }

    @Override
    public List<Tema> findVitrineAtivos() {
        return repository.findVitrineAtivosOrdered();
    }

    @Override
    public Tema findById(Long id) {
        Tema tema = repository.findById(id);
        if (tema == null) {
            throw new NotFoundException("Tema não encontrado");
        }
        return tema;
    }

    @Override
    public Tema findVitrineBySlug(String slug) {
        if (slug == null || slug.isBlank()) {
            throw new NotFoundException("Tema não encontrado");
        }
        Tema tema = repository.findVitrineBySlug(slug.trim());
        if (tema == null) {
            throw new NotFoundException("Tema não encontrado");
        }
        return tema;
    }

    @Override
    @Transactional
    public Tema create(TemaRequestDTO dto) {
        String nome = dto.nome().trim();
        String slug = gerarSlug(dto.slug() != null && !dto.slug().isBlank() ? dto.slug() : nome);

        validarUnicidade(nome, slug, null);

        Tema tema = new Tema();
        tema.setNome(nome);
        tema.setSlug(slug);
        tema.setDescricao(dto.descricao() != null ? dto.descricao().trim() : null);
        tema.setCorDestaque(normalizarCor(dto.corDestaque()));
        tema.setAtivo(dto.ativo() != null ? dto.ativo() : true);
        tema.setOrdemExibicao(dto.ordemExibicao() != null ? dto.ordemExibicao() : 0);
        tema.setAcessivelFrontend(true);

        repository.persist(tema);
        return tema;
    }

    @Override
    @Transactional
    public void update(Long id, TemaRequestDTO dto) {
        Tema entidade = findById(id);
        String nome = dto.nome().trim();
        String slug = gerarSlug(dto.slug() != null && !dto.slug().isBlank() ? dto.slug() : nome);

        validarUnicidade(nome, slug, id);

        entidade.setNome(nome);
        entidade.setSlug(slug);
        entidade.setDescricao(dto.descricao() != null ? dto.descricao().trim() : null);
        entidade.setCorDestaque(normalizarCor(dto.corDestaque()));
        if (dto.ativo() != null) {
            entidade.setAtivo(dto.ativo());
        }
        if (dto.ordemExibicao() != null) {
            entidade.setOrdemExibicao(dto.ordemExibicao());
        }
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Tema entidade = repository.findAcessivelById(id);
        if (entidade == null) {
            throw new NotFoundException("Tema não encontrado");
        }
        entidade.softDelete();
    }

    @Override
    @Transactional
    public Tema restaurar(Long id) {
        Tema entidade = findById(id);
        entidade.restaurar();
        return entidade;
    }

    @Override
    @Transactional
    public Tema uploadImagem(Long id, FileUpload file) {
        Tema entidade = findById(id);
        String newKey = storageService.upload(IMAGE_PREFIX, id, file);
        String oldKey = entidade.getImageKey();
        entidade.setImageKey(newKey);
        if (oldKey != null && !oldKey.isBlank()) {
            storageService.delete(oldKey);
        }
        return entidade;
    }

    @Override
    public StorageObject downloadImagem(Long id) {
        Tema entidade = repository.findAcessivelById(id);
        if (entidade == null) {
            throw new NotFoundException("Tema não encontrado");
        }
        if (entidade.getImageKey() == null || entidade.getImageKey().isBlank()) {
            throw new NotFoundException("Imagem não encontrada para o Tema");
        }
        return storageService.download(entidade.getImageKey());
    }

    @Override
    @Transactional
    public void deleteImagem(Long id) {
        Tema entidade = findById(id);
        String oldKey = entidade.getImageKey();
        if (oldKey != null && !oldKey.isBlank()) {
            entidade.setImageKey(null);
            storageService.delete(oldKey);
        }
    }

    private void validarUnicidade(String nome, String slug, Long ignoreId) {
        Tema existenteNome = repository.findByNomeAny(nome);
        if (existenteNome != null && !existenteNome.getId().equals(ignoreId)) {
            if (!existenteNome.isAcessivelFrontend()) {
                throw new BadRequestException("Já existe um tema excluído com este nome. Restaure-o no painel administrativo.");
            }
            throw new BadRequestException("Já existe um tema cadastrado com este nome.");
        }

        Tema existenteSlug = repository.findBySlugAny(slug);
        if (existenteSlug != null && !existenteSlug.getId().equals(ignoreId)) {
            if (!existenteSlug.isAcessivelFrontend()) {
                throw new BadRequestException("Já existe um tema excluído com este slug. Restaure-o no painel administrativo.");
            }
            throw new BadRequestException("Já existe um tema cadastrado com este slug.");
        }
    }

    private String gerarSlug(String input) {
        String normalized = Normalizer.normalize(input, Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        if (normalized.isBlank()) {
            throw new BadRequestException("Não foi possível gerar um slug válido para o tema.");
        }
        return normalized;
    }

    private String normalizarCor(String cor) {
        if (cor == null || cor.isBlank()) {
            return DEFAULT_COLOR;
        }
        return cor.trim();
    }
}
