package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;

import org.jboss.resteasy.reactive.multipart.FileUpload;

import br.unitins.tp1.xadrez.e.comerce.DTO.KitPecaRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.model.ItemKit;
import br.unitins.tp1.xadrez.e.comerce.model.KitPeca;
import br.unitins.tp1.xadrez.e.comerce.model.Tema;
import br.unitins.tp1.xadrez.e.comerce.repository.FabricanteRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.KitPecaRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PecaRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.TemaRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.NotFoundException;

@ApplicationScoped
public class KitPecaServiceImpl implements KitPecaService {

    @Inject
    KitPecaRepository repository;

    @Inject
    PecaRepository pecaRepository;

    @Inject
    FabricanteRepository fabricanteRepository;

    @Inject
    TemaRepository temaRepository;

    @Inject
    StorageService storageService;

    private static final String IMAGE_PREFIX = "kit-peca";

    @Override
    public List<KitPeca> findAll() {
        return repository.findAllAcessiveis().list();
    }

    @Override
    public KitPeca findById(Long id) {
        KitPeca kitPeca = repository.findAcessivelById(id);

        if (kitPeca == null) {
            throw new NotFoundException("Kit de Peças não encontrado");
        }

        return kitPeca;
    }

    @Override
    @Transactional
    public KitPeca create(KitPecaRequestDTO dto) {
        var fabricante = fabricanteRepository.findAcessivelById(dto.fabricanteId());
        if (fabricante == null) {
            throw new NotFoundException("Fabricante não encontrado");
        }
        Tema tema = resolverTema(dto.temaId());

        KitPeca kitPeca = new KitPeca();
        kitPeca.setNome(dto.nome() != null && !dto.nome().isBlank() ? dto.nome().trim() : null);
        kitPeca.setFabricante(fabricante);
        kitPeca.setTema(tema);
        kitPeca.setCustoProducao(dto.custoProducao());
        kitPeca.setItens(dto.itens().stream().map(itemDto -> {
            var peca = pecaRepository.findAcessivelById(itemDto.pecaId());
            if (peca == null) {
                throw new NotFoundException("Peça com ID " + itemDto.pecaId() + " não encontrada");
            }

            ItemKit item = new ItemKit();
            item.setKit(kitPeca);
            item.setPeca(peca);
            item.setQuantidade(itemDto.quantidade());
            return item;
        }).toList());

        repository.persist(kitPeca);
        return kitPeca;
    }

    @Override
    @Transactional
    public void update(Long id, KitPecaRequestDTO dto) {
        KitPeca entidade = repository.findAcessivelById(id);

        if (entidade == null) {
            throw new NotFoundException("Kit de Peças não encontrado");
        }

        var fabricante = fabricanteRepository.findAcessivelById(dto.fabricanteId());
        if (fabricante == null) {
            throw new NotFoundException("Fabricante não encontrado");
        }
        Tema tema = resolverTema(dto.temaId());

        entidade.setNome(dto.nome() != null && !dto.nome().isBlank() ? dto.nome().trim() : null);
        entidade.setFabricante(fabricante);
        entidade.setTema(tema);
        entidade.setCustoProducao(dto.custoProducao());

        entidade.getItens().clear();
        for (var itemDto : dto.itens()) {
            var peca = pecaRepository.findAcessivelById(itemDto.pecaId());
            if (peca == null) {
                throw new NotFoundException("Peça com ID " + itemDto.pecaId() + " não encontrada");
            }

            ItemKit item = new ItemKit();
            item.setKit(entidade);
            item.setPeca(peca);
            item.setQuantidade(itemDto.quantidade());
            entidade.getItens().add(item);
        }
    }

    @Override
    @Transactional
    public void delete(Long id) {
        KitPeca entidade = repository.findAcessivelById(id);

        if (entidade == null) {
            throw new NotFoundException("Kit de Peças não encontrado");
        }

        entidade.softDelete();
    }

    @Override
    @Transactional
    public KitPeca uploadImagem(Long id, FileUpload file) {
        KitPeca entidade = repository.findAcessivelById(id);
        if (entidade == null) {
            throw new NotFoundException("Kit de Peças não encontrado");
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
        KitPeca entidade = repository.findAcessivelById(id);
        if (entidade == null) {
            throw new NotFoundException("Kit de Peças não encontrado");
        }
        if (entidade.getImageKey() == null || entidade.getImageKey().isBlank()) {
            throw new NotFoundException("Imagem não encontrada para o Kit de Peças");
        }
        return storageService.download(entidade.getImageKey());
    }

    @Override
    @Transactional
    public void deleteImagem(Long id) {
        KitPeca entidade = repository.findAcessivelById(id);
        if (entidade == null) {
            throw new NotFoundException("Kit de Peças não encontrado");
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
