package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;

import org.jboss.resteasy.reactive.multipart.FileUpload;

import br.unitins.tp1.xadrez.e.comerce.DTO.TabuleiroRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Tabuleiro;
import br.unitins.tp1.xadrez.e.comerce.repository.FabricanteRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.MaterialRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.TabuleiroRepository;
import io.quarkus.panache.common.Sort;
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
    StorageService storageService;

    @Override
    public List<Tabuleiro> findAll() {
        return repository.listAll(Sort.by("id"));
    }

    @Override
    public Tabuleiro findById(Long id) {
        Tabuleiro tabuleiro = repository.findById(id);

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
    public Tabuleiro create(TabuleiroRequestDTO dto) {
        var material = materialRepository.findById(dto.materialId());
        if (material == null) {
            throw new NotFoundException("Material não encontrado");
        }

        var fabricante = fabricanteRepository.findById(dto.fabricanteId());
        if (fabricante == null) {
            throw new NotFoundException("Fabricante não encontrado");
        }

        Tabuleiro tabuleiro = new Tabuleiro();
        tabuleiro.setTamanho(dto.tamanho());
        tabuleiro.setCustoProducao(dto.custoProducao());
        tabuleiro.setMaterial(material);
        tabuleiro.setFabricante(fabricante);

        repository.persist(tabuleiro);
        return tabuleiro;
    }

    @Override
    public void update(Long id, TabuleiroRequestDTO dto) {
        Tabuleiro entidade = repository.findById(id);

        if (entidade == null) {
            throw new NotFoundException("Tabuleiro não encontrado");
        }

        var material = materialRepository.findById(dto.materialId());
        if (material == null) {
            throw new NotFoundException("Material não encontrado");
        }

        var fabricante = fabricanteRepository.findById(dto.fabricanteId());
        if (fabricante == null) {
            throw new NotFoundException("Fabricante não encontrado");
        }

        entidade.setTamanho(dto.tamanho());
        entidade.setCustoProducao(dto.custoProducao());
        entidade.setMaterial(material);
        entidade.setFabricante(fabricante);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Tabuleiro entidade = repository.findById(id);

        if (entidade == null) {
            throw new NotFoundException("Tabuleiro não encontrado");
        }

        String imageKey = entidade.getImageKey();
        repository.delete(entidade);
        storageService.delete(imageKey);
    }

    @Override
    @Transactional
    public Tabuleiro uploadImagem(Long id, FileUpload file) {
        Tabuleiro entidade = repository.findById(id);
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
        Tabuleiro entidade = repository.findById(id);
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
        Tabuleiro entidade = repository.findById(id);
        if (entidade == null) {
            throw new NotFoundException("Tabuleiro não encontrado");
        }
        String oldKey = entidade.getImageKey();
        if (oldKey != null && !oldKey.isBlank()) {
            entidade.setImageKey(null);
            storageService.delete(oldKey);
        }
    }
}
