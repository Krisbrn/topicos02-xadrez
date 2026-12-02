package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;

import org.jboss.resteasy.reactive.multipart.FileUpload;

import br.unitins.tp1.xadrez.e.comerce.DTO.TabuleiroRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Tabuleiro;
import br.unitins.tp1.xadrez.e.comerce.model.Tema;
import br.unitins.tp1.xadrez.e.comerce.repository.FabricanteRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.MaterialRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.TabuleiroRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.TemaRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.NotFoundException;

@ApplicationScoped
public class TabuleiroServiceImpl implements TabuleiroService {

    private static final String IMAGE_PREFIX = "tabuleiro";

    @Inject
    TabuleiroRepository repository;

    @Inject
    MaterialRepository materialRepository;

    @Inject
    FabricanteRepository fabricanteRepository;

    @Inject
    TemaRepository temaRepository;

    @Inject
    StorageService storageService;

    @Override
    public List<Tabuleiro> findAll() {
        return repository.findAllAcessiveis().list();
    }

    @Override
    public Tabuleiro findById(Long id) {
        Tabuleiro tabuleiro = repository.findAcessivelById(id);

        if (tabuleiro == null) {
            throw new NotFoundException("Tabuleiro não encontrado");
        }

        return tabuleiro;
    }

    @Override
    public List<Tabuleiro> findByTamanho(String tamanho) {
        return repository.findByTamanho(tamanho).list();
    }

    @Override
    public List<Tabuleiro> findByMaterial(Long materialId) {
        return repository.findByMaterial(materialId).list();
    }

    @Override
    @Transactional
    public Tabuleiro create(TabuleiroRequestDTO dto) {
        var material = materialRepository.findAcessivelById(dto.materialId());
        if (material == null) {
            throw new NotFoundException("Material não encontrado");
        }

        var fabricante = fabricanteRepository.findAcessivelById(dto.fabricanteId());
        if (fabricante == null) {
            throw new NotFoundException("Fabricante não encontrado");
        }
        Tema tema = resolverTema(dto.temaId());

        Tabuleiro tabuleiro = new Tabuleiro();
        tabuleiro.setTamanho(dto.tamanho());
        tabuleiro.setNomeTematico(dto.nomeTematico() != null && !dto.nomeTematico().isBlank() ? dto.nomeTematico().trim() : null);
        tabuleiro.setCustoProducao(dto.custoProducao());
        tabuleiro.setMaterial(material);
        tabuleiro.setFabricante(fabricante);
        tabuleiro.setTema(tema);

        repository.persist(tabuleiro);
        return tabuleiro;
    }

    @Override
    @Transactional
    public void update(Long id, TabuleiroRequestDTO dto) {
        Tabuleiro entidade = repository.findAcessivelById(id);

        if (entidade == null) {
            throw new NotFoundException("Tabuleiro não encontrado");
        }

        var material = materialRepository.findAcessivelById(dto.materialId());
        if (material == null) {
            throw new NotFoundException("Material não encontrado");
        }

        var fabricante = fabricanteRepository.findAcessivelById(dto.fabricanteId());
        if (fabricante == null) {
            throw new NotFoundException("Fabricante não encontrado");
        }
        Tema tema = resolverTema(dto.temaId());

        entidade.setTamanho(dto.tamanho());
        entidade.setNomeTematico(dto.nomeTematico() != null && !dto.nomeTematico().isBlank() ? dto.nomeTematico().trim() : null);
        entidade.setCustoProducao(dto.custoProducao());
        entidade.setMaterial(material);
        entidade.setFabricante(fabricante);
        entidade.setTema(tema);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Tabuleiro entidade = repository.findAcessivelById(id);

        if (entidade == null) {
            throw new NotFoundException("Tabuleiro não encontrado");
        }

        entidade.softDelete();
    }

    @Override
    @Transactional
    public Tabuleiro uploadImagem(Long id, FileUpload file) {
        Tabuleiro entidade = repository.findAcessivelById(id);
        if (entidade == null) {
            throw new NotFoundException("Tabuleiro não encontrado");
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
        Tabuleiro entidade = repository.findAcessivelById(id);
        if (entidade == null) {
            throw new NotFoundException("Tabuleiro não encontrado");
        }
        if (entidade.getImageKey() == null || entidade.getImageKey().isBlank()) {
            throw new NotFoundException("Imagem não encontrada para o Tabuleiro");
        }
        return storageService.download(entidade.getImageKey());
    }

    @Override
    @Transactional
    public void deleteImagem(Long id) {
        Tabuleiro entidade = repository.findAcessivelById(id);
        if (entidade == null) {
            throw new NotFoundException("Tabuleiro não encontrado");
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
