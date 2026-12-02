package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;

import org.jboss.resteasy.reactive.multipart.FileUpload;

import br.unitins.tp1.xadrez.e.comerce.DTO.JogoXadrezRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.JogoXadrezMapper;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.KitPeca;
import br.unitins.tp1.xadrez.e.comerce.model.Relogio;
import br.unitins.tp1.xadrez.e.comerce.model.Tabuleiro;
import br.unitins.tp1.xadrez.e.comerce.model.Tema;
import br.unitins.tp1.xadrez.e.comerce.repository.JogoXadrezRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.KitPecaRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.RelogioRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.TabuleiroRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.TemaRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.NotFoundException;

@ApplicationScoped
public class JogoXadrezServiceImpl implements JogoXadrezService {

    @Inject
    JogoXadrezRepository repository;

    @Inject
    KitPecaRepository kitPecaRepository;

    @Inject
    TabuleiroRepository tabuleiroRepository;

    @Inject
    RelogioRepository relogioRepository;

    @Inject
    TemaRepository temaRepository;

    @Inject
    StorageService storageService;

    private static final String IMAGE_PREFIX = "jogo-xadrez";

    @Override
    public List<JogoXadrez> findAll() {
        return repository.findAllAcessiveis().list();
    }

    @Override
    public JogoXadrez findById(Long id) {
        JogoXadrez jogoXadrez = repository.findAcessivelById(id);

        if (jogoXadrez == null) {
            throw new NotFoundException("Jogo Completo não encontrado");
        }

        return jogoXadrez;
    }

    @Override
    public List<JogoXadrez> findByKitPeca(Long kitPecaId) {
        return repository.findByKitPeca(kitPecaId).list();
    }

    @Override
    public List<JogoXadrez> findByTabuleiro(Long tabuleiroId) {
        return repository.findByTabuleiro(tabuleiroId).list();
    }

    @Override
    public List<JogoXadrez> findByTemaSlug(String slug) {
        return repository.findByTemaSlug(slug).list();
    }

    @Override
    @Transactional
    public JogoXadrez create(JogoXadrezRequestDTO dto) {
        KitPeca kitPeca = kitPecaRepository.findAcessivelById(dto.kitPecaId());
        Tabuleiro tabuleiro = tabuleiroRepository.findAcessivelById(dto.tabuleiroId());
        Relogio relogio = dto.relogioId() != null ? relogioRepository.findAcessivelById(dto.relogioId()) : null;
        Tema tema = resolverTema(dto.temaId());

        if (kitPeca == null) {
            throw new NotFoundException("Kit de Peças não encontrado");
        }
        if (tabuleiro == null) {
            throw new NotFoundException("Tabuleiro não encontrado");
        }

        JogoXadrez jogoXadrez = JogoXadrezMapper.toEntity(dto, kitPeca, tabuleiro, relogio, tema);
        repository.persist(jogoXadrez);
        return jogoXadrez;
    }

    @Override
    @Transactional
    public void update(Long id, JogoXadrezRequestDTO dto) {
        JogoXadrez entidade = repository.findAcessivelById(id);

        if (entidade == null) {
            throw new NotFoundException("Jogo Completo não encontrado");
        }

        KitPeca kitPeca = kitPecaRepository.findAcessivelById(dto.kitPecaId());
        Tabuleiro tabuleiro = tabuleiroRepository.findAcessivelById(dto.tabuleiroId());
        Relogio relogio = dto.relogioId() != null ? relogioRepository.findAcessivelById(dto.relogioId()) : null;
        Tema tema = resolverTema(dto.temaId());

        if (kitPeca == null) {
            throw new NotFoundException("Kit de Peças não encontrado");
        }
        if (tabuleiro == null) {
            throw new NotFoundException("Tabuleiro não encontrado");
        }

        JogoXadrez jogoXadrez = JogoXadrezMapper.toEntity(dto, kitPeca, tabuleiro, relogio, tema);

        entidade.setNome(jogoXadrez.getNome());
        entidade.setPreco(jogoXadrez.getPreco());
        entidade.setDescricao(jogoXadrez.getDescricao());
        entidade.setEstoqueDisponivel(jogoXadrez.getEstoqueDisponivel());
        entidade.setKitPeca(jogoXadrez.getKitPeca());
        entidade.setTabuleiro(jogoXadrez.getTabuleiro());
        entidade.setRelogio(jogoXadrez.getRelogio());
        entidade.setTema(jogoXadrez.getTema());
        entidade.setCustoProducao(jogoXadrez.getCustoProducao());
    }

    @Override
    @Transactional
    public void delete(Long id) {
        JogoXadrez entidade = repository.findAcessivelById(id);

        if (entidade == null) {
            throw new NotFoundException("Jogo Completo não encontrado");
        }

        entidade.softDelete();
    }

    @Override
    @Transactional
    public JogoXadrez uploadImagem(Long id, FileUpload file) {
        JogoXadrez entidade = repository.findAcessivelById(id);
        if (entidade == null) {
            throw new NotFoundException("Jogo Completo não encontrado");
        }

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
        JogoXadrez entidade = repository.findAcessivelById(id);
        if (entidade == null) {
            throw new NotFoundException("Jogo Completo não encontrado");
        }
        if (entidade.getImageKey() == null || entidade.getImageKey().isBlank()) {
            throw new NotFoundException("Imagem não encontrada para o Jogo Completo");
        }
        return storageService.download(entidade.getImageKey());
    }

    @Override
    @Transactional
    public void deleteImagem(Long id) {
        JogoXadrez entidade = repository.findAcessivelById(id);
        if (entidade == null) {
            throw new NotFoundException("Jogo Completo não encontrado");
        }
        String oldKey = entidade.getImageKey();
        if (oldKey != null && !oldKey.isBlank()) {
            entidade.setImageKey(null);
            storageService.delete(oldKey);
        }
    }

    private Tema resolverTema(Long temaId) {
        if (temaId == null) {
            return null;
        }
        Tema tema = temaRepository.findAcessivelById(temaId);
        if (tema == null) {
            throw new NotFoundException("Tema não encontrado");
        }
        return tema;
    }
}
