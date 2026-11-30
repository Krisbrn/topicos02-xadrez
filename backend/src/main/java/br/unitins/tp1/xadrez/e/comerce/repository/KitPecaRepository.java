package br.unitins.tp1.xadrez.e.comerce.repository;

import br.unitins.tp1.xadrez.e.comerce.model.KitPeca;
import io.quarkus.hibernate.orm.panache.PanacheQuery;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class KitPecaRepository implements PanacheRepository<KitPeca> {

    public PanacheQuery<KitPeca> findAllAcessiveis() {
        return find("acessivelFrontend = true order by id");
    }

    public KitPeca findAcessivelById(Long id) {
        return find("id = ?1 and acessivelFrontend = true", id).firstResult();
    }
}
