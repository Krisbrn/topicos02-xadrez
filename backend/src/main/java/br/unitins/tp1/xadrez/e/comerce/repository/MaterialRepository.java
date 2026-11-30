package br.unitins.tp1.xadrez.e.comerce.repository;

import br.unitins.tp1.xadrez.e.comerce.model.Material;
import io.quarkus.hibernate.orm.panache.PanacheQuery;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class MaterialRepository implements PanacheRepository<Material> {

    public PanacheQuery<Material> findAllAcessiveis() {
        return find("acessivelFrontend = true order by id");
    }

    public Material findAcessivelById(Long id) {
        return find("id = ?1 and acessivelFrontend = true", id).firstResult();
    }

    public PanacheQuery<Material> findByNome(String nome) {
        return find("UPPER(nome) LIKE UPPER(?1) and acessivelFrontend = true order by id", "%" + nome + "%");
    }
}
