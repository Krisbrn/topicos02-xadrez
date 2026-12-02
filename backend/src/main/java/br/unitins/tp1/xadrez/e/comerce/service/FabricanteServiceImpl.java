package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.model.Fabricante;
import br.unitins.tp1.xadrez.e.comerce.repository.FabricanteRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.NotFoundException;

@ApplicationScoped
public class FabricanteServiceImpl implements FabricanteService {

    @Inject
    FabricanteRepository repository;

    @Override
    public List<Fabricante> findAll() {
        return repository.findAllAcessiveis().list();
    }

    @Override
    public Fabricante findById(Long id) {
        Fabricante fabricante = repository.findAcessivelById(id);

        if (fabricante == null) {
            throw new NotFoundException("Fabricante não encontrado");
        }

        return fabricante;
    }

    @Override
    public List<Fabricante> findByNome(String nome) {
        return repository.findByNome(nome).list();
    }

    @Override
    public Fabricante findByCnpj(String cnpj) {
        Fabricante fabricante = repository.findByCnpj(cnpj);

        if (fabricante == null) {
            throw new NotFoundException("Fabricante não encontrado");
        }

        return fabricante;
    }

    @Override
    @Transactional
    public Fabricante create(Fabricante fabricante) {
        repository.persist(fabricante);
        return fabricante;
    }

    @Override
    @Transactional
    public void update(Long id, Fabricante fabricante) {
        Fabricante entidade = repository.findAcessivelById(id);

        if (entidade == null) {
            throw new NotFoundException("Fabricante não encontrado");
        }

        entidade.setNome(fabricante.getNome());
        entidade.setCnpj(fabricante.getCnpj());
        entidade.setTelefone(fabricante.getTelefone());
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Fabricante entidade = repository.findAcessivelById(id);

        if (entidade == null) {
            throw new NotFoundException("Fabricante não encontrado");
        }

        entidade.softDelete();
    }
}
