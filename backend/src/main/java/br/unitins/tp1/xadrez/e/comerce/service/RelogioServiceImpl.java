package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;
import java.util.Set;
import java.util.HashSet;
import java.util.stream.Collectors;

import org.jboss.resteasy.reactive.multipart.FileUpload;

import br.unitins.tp1.xadrez.e.comerce.DTO.RelogioAnalogicoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.RelogioDigitalRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.RelogioRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Relogio;
import br.unitins.tp1.xadrez.e.comerce.model.RelogioAnalogico;
import br.unitins.tp1.xadrez.e.comerce.model.RelogioDigital;
import br.unitins.tp1.xadrez.e.comerce.model.ModoTempo;
import br.unitins.tp1.xadrez.e.comerce.model.Mecanismo;
import jakarta.ws.rs.BadRequestException;
import br.unitins.tp1.xadrez.e.comerce.repository.FabricanteRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.RelogioRepository;
import io.quarkus.panache.common.Sort;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.NotFoundException;

@ApplicationScoped
public class RelogioServiceImpl implements RelogioService {

    @Inject 
    RelogioRepository repository;

    @Inject
    FabricanteRepository fabricanteRepository;

    @Inject
    StorageService storageService;

    private static final String IMAGE_PREFIX = "relogio";

    @Override
    public List<Relogio> findAll() {
        return repository.listAll(Sort.by("id"));
    }

    @Override
    public Relogio findById(Long id) {
        Relogio relogio = repository.findById(id);

        if (relogio == null) {
            throw new NotFoundException("Relógio não encontrado");
        }

        return relogio;
    }

    @Override
    public List<Relogio> findByMarca(String marca) {
        return repository.findByMarca(marca).list();
    }

    @Override
    public List<Relogio> findByTipo(Long idTipo) {
        if (idTipo == null) {
            throw new IllegalArgumentException("ID do tipo não pode ser nulo");
        }
        
        List<Relogio> todos = repository.listAll(Sort.by("id"));
        
        if (idTipo == 1) {
            return todos.stream()
                    .filter(r -> r instanceof RelogioDigital)
                    .collect(Collectors.toList());
        } else if (idTipo == 2) {
            return todos.stream()
                    .filter(r -> r instanceof RelogioAnalogico)
                    .collect(Collectors.toList());
        }
        
        throw new IllegalArgumentException("Tipo de relógio inválido. Use 1 para Digital ou 2 para Analógico");
    }

    public List<Relogio> findByTipo(String tipo) {
        List<Relogio> todos = repository.listAll(Sort.by("id"));
        
        if ("digital".equalsIgnoreCase(tipo)) {
            return todos.stream()
                    .filter(r -> r instanceof RelogioDigital)
                    .collect(Collectors.toList());
        } else if ("analogico".equalsIgnoreCase(tipo)) {
            return todos.stream()
                    .filter(r -> r instanceof RelogioAnalogico)
                    .collect(Collectors.toList());
        }
        return todos;
    }

    @Override
    @Transactional
    public Relogio create(RelogioRequestDTO dto) {
        var fabricante = fabricanteRepository.findById(dto.fabricanteId());
        if (fabricante == null) {
            throw new NotFoundException("Fabricante não encontrado");
        }

        if (dto instanceof RelogioAnalogicoRequestDTO analDto) {
            RelogioAnalogico anal = new RelogioAnalogico();
            anal.setModelo(analDto.modelo());
            anal.setDimensoes(analDto.dimensoes());
            anal.setCustoProducao(analDto.custoProducao());
            anal.setFabricante(fabricante);
            anal.setTemBandeira(analDto.temBandeira());
            anal.setNecessitaPilha(analDto.necessitaPilha());
            anal.setMecanismo(Mecanismo.valueOf(analDto.mecanismo().longValue()));

            repository.persist(anal);
            return anal;
        }

        if (dto instanceof RelogioDigitalRequestDTO digDto) {
            RelogioDigital digital = new RelogioDigital();
            digital.setModelo(digDto.modelo());
            digital.setDimensoes(digDto.dimensoes());
            digital.setCustoProducao(digDto.custoProducao());
            digital.setFabricante(fabricante);
            digital.setIncremenento(digDto.incremento());
            digital.setDisplayDuplo(digDto.displayDuplo());
            digital.setTemBuzzer(digDto.temBuzzer());
            Set<ModoTempo> modos = new HashSet<>();
            for (String m : digDto.modoTempo()) {
                try {
                    modos.add(ModoTempo.valueOf(m.toUpperCase()));
                } catch (IllegalArgumentException ex) {
                    throw new BadRequestException("Modo de tempo inválido: " + m);
                }
            }
            digital.setModoTempo(modos);

            repository.persist(digital);
            return digital;
        }

        throw new BadRequestException("Tipo de relógio inválido ou ausente");
    }

    @Override
    @Transactional
    public void update(Long id, RelogioRequestDTO dto) {
        Relogio existente = repository.findById(id);

        if (existente == null) {
            throw new NotFoundException("Relógio não encontrado");
        }

        var fabricante = fabricanteRepository.findById(dto.fabricanteId());
        if (fabricante == null) {
            throw new NotFoundException("Fabricante não encontrado");
        }

        existente.setModelo(dto.modelo());
        existente.setDimensoes(dto.dimensoes());
        existente.setCustoProducao(dto.custoProducao());
        existente.setFabricante(fabricante);

        if (dto instanceof RelogioDigitalRequestDTO digDto) {
            if (!(existente instanceof RelogioDigital rd)) {
                throw new BadRequestException("Relógio existente é analógico. Não é permitido atualizar o tipo para DIGITAL; crie um novo relógio digital em vez disso.");
            }
            rd.setIncremenento(digDto.incremento());
            rd.setDisplayDuplo(digDto.displayDuplo());
            rd.setTemBuzzer(digDto.temBuzzer());
            Set<ModoTempo> modos = new HashSet<>();
            for (String m : digDto.modoTempo()) {
                try {
                    modos.add(ModoTempo.valueOf(m.toUpperCase()));
                } catch (IllegalArgumentException ex) {
                    throw new BadRequestException("Modo de tempo inválido: " + m);
                }
            }
            rd.setModoTempo(modos);
            return;
        }

        if (dto instanceof RelogioAnalogicoRequestDTO analDto) {
            if (!(existente instanceof RelogioAnalogico ra)) {
                throw new BadRequestException("Relógio existente é digital. Não é permitido atualizar o tipo para ANALOGICO; crie um novo relógio analógico em vez disso.");
            }
            ra.setTemBandeira(analDto.temBandeira());
            ra.setNecessitaPilha(analDto.necessitaPilha());
            ra.setMecanismo(Mecanismo.valueOf(analDto.mecanismo().longValue()));
            return;
        }

        throw new BadRequestException("Tipo de relógio inválido ou ausente");
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Relogio existente = repository.findById(id);

        if (existente == null) {
            throw new NotFoundException("Relógio não encontrado");
        }

        String imageKey = existente.getImageKey();
        repository.delete(existente);
        storageService.delete(imageKey);
    }

    @Override
    @Transactional
    public Relogio uploadImagem(Long id, FileUpload file) {
        Relogio existente = repository.findById(id);
        if (existente == null) {
            throw new NotFoundException("Relógio não encontrado");
        }

        String newKey = storageService.upload(IMAGE_PREFIX, id, file);
        String oldKey = existente.getImageKey();
        existente.setImageKey(newKey);
        if (oldKey != null && !oldKey.isBlank()) {
            storageService.delete(oldKey);
        }
        return existente;
    }

    @Override
    public StorageObject downloadImagem(Long id) {
        Relogio existente = repository.findById(id);
        if (existente == null) {
            throw new NotFoundException("Relógio não encontrado");
        }
        if (existente.getImageKey() == null || existente.getImageKey().isBlank()) {
            throw new NotFoundException("Imagem não encontrada para o Relógio");
        }
        return storageService.download(existente.getImageKey());
    }

    @Override
    @Transactional
    public void deleteImagem(Long id) {
        Relogio existente = repository.findById(id);
        if (existente == null) {
            throw new NotFoundException("Relógio não encontrado");
        }
        String oldKey = existente.getImageKey();
        if (oldKey != null && !oldKey.isBlank()) {
            existente.setImageKey(null);
            storageService.delete(oldKey);
        }
    }
}