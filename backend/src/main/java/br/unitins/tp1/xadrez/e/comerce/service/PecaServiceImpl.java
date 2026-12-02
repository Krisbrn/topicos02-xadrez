package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;

import org.jboss.resteasy.reactive.multipart.FileUpload;

import br.unitins.tp1.xadrez.e.comerce.DTO.PecaRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.model.CorPeca;
import br.unitins.tp1.xadrez.e.comerce.model.Peca;
import br.unitins.tp1.xadrez.e.comerce.model.Tema;
import br.unitins.tp1.xadrez.e.comerce.model.TipoPeca;
import br.unitins.tp1.xadrez.e.comerce.repository.MaterialRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PecaRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.TemaRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.NotFoundException;

@ApplicationScoped
public class PecaServiceImpl implements PecaService {

    private static final String IMAGE_PREFIX = "peca";

    @Inject
    PecaRepository repository;

    @Inject
    MaterialRepository materialRepository;

    @Inject
    TemaRepository temaRepository;

    @Inject
    StorageService storageService;

    @Override
    public List<Peca> findAll() {
        return repository.findAllAcessiveis().list();
    }

    @Override
    public Peca findById(Long id) {
        Peca peca = repository.findAcessivelById(id);

        if (peca == null) {
            throw new NotFoundException("Peça não encontrada");
        }

        return peca;
    }

    @Override
    public List<Peca> findByCor(Long corId) {
        CorPeca cor = CorPeca.valueOf(corId);
        return repository.findByCor(cor).list();
    }

    @Override
    public List<Peca> findByTipo(Long tipoId) {
        TipoPeca tipo = TipoPeca.valueOf(tipoId);
        return repository.findByTipo(tipo).list();
    }

    @Override
    public List<Peca> findByMaterial(Long materialId) {
        return repository.findByMaterial(materialId).list();
    }

    @Override
    @Transactional
    public Peca create(PecaRequestDTO dto) {
        var material = materialRepository.findAcessivelById(dto.materialId());
        if (material == null) {
            throw new NotFoundException("Material não encontrado");
        }
        Tema tema = resolverTema(dto.temaId());

        Peca peca = new Peca();
        peca.setCor(CorPeca.valueOf(dto.corId()));
        peca.setTipo(TipoPeca.valueOf(dto.tipoId()));
        peca.setMaterial(material);
        peca.setDiametroCm(dto.diametroCm());
        peca.setAlturaCm(dto.alturaCm());
        peca.setPersonagem(dto.personagem() != null && !dto.personagem().isBlank() ? dto.personagem().trim() : null);
        peca.setTema(tema);

        repository.persist(peca);
        return peca;
    }

    @Override
    @Transactional
    public void update(Long id, PecaRequestDTO dto) {
        Peca entidade = repository.findAcessivelById(id);

        if (entidade == null) {
            throw new NotFoundException("Peça não encontrada");
        }

        var material = materialRepository.findAcessivelById(dto.materialId());
        if (material == null) {
            throw new NotFoundException("Material não encontrado");
        }
        Tema tema = resolverTema(dto.temaId());

        entidade.setCor(CorPeca.valueOf(dto.corId()));
        entidade.setTipo(TipoPeca.valueOf(dto.tipoId()));
        entidade.setMaterial(material);
        entidade.setDiametroCm(dto.diametroCm());
        entidade.setAlturaCm(dto.alturaCm());
        entidade.setPersonagem(dto.personagem() != null && !dto.personagem().isBlank() ? dto.personagem().trim() : null);
        entidade.setTema(tema);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Peca entidade = repository.findAcessivelById(id);

        if (entidade == null) {
            throw new NotFoundException("Peça não encontrada");
        }

        entidade.softDelete();
    }

    @Override
    @Transactional
    public Peca uploadImagem(Long id, FileUpload file) {
        Peca entidade = repository.findAcessivelById(id);
        if (entidade == null) {
            throw new NotFoundException("Peça não encontrada");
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
        Peca entidade = repository.findAcessivelById(id);
        if (entidade == null) {
            throw new NotFoundException("Peça não encontrada");
        }
        if (entidade.getImageKey() == null || entidade.getImageKey().isBlank()) {
            throw new NotFoundException("Imagem não encontrada para a Peça");
        }
        return storageService.download(entidade.getImageKey());
    }

    @Override
    @Transactional
    public void deleteImagem(Long id) {
        Peca entidade = repository.findAcessivelById(id);
        if (entidade == null) {
            throw new NotFoundException("Peça não encontrada");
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
