package br.unitins.tp1.xadrez.e.comerce.repository;

import br.unitins.tp1.xadrez.e.comerce.model.Fabricante;
import io.quarkus.hibernate.orm.panache.PanacheQuery;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class FabricanteRepository implements PanacheRepository<Fabricante> {

    public PanacheQuery<Fabricante> findAllAcessiveis() {
        return find("acessivelFrontend = true order by id");
    }

    public Fabricante findAcessivelById(Long id) {
        return find("id = ?1 and acessivelFrontend = true", id).firstResult();
    }

    public PanacheQuery<Fabricante> findByNome(String nome) {
        return find("UPPER(nome) LIKE UPPER(?1) and acessivelFrontend = true order by id", "%" + nome + "%");
    }

    public Fabricante findByCnpj(String cnpj) {
        return find("cnpj = ?1 and acessivelFrontend = true", cnpj).firstResult();
    }
}
