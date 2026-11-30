package br.unitins.tp1.xadrez.e.comerce.repository;

import br.unitins.tp1.xadrez.e.comerce.model.CorPeca;
import br.unitins.tp1.xadrez.e.comerce.model.Peca;
import br.unitins.tp1.xadrez.e.comerce.model.TipoPeca;
import io.quarkus.hibernate.orm.panache.PanacheQuery;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class PecaRepository implements PanacheRepository<Peca> {

    public PanacheQuery<Peca> findAllAcessiveis() {
        return find("acessivelFrontend = true order by id");
    }

    public Peca findAcessivelById(Long id) {
        return find("id = ?1 and acessivelFrontend = true", id).firstResult();
    }

    public PanacheQuery<Peca> findByCor(CorPeca cor) {
        return find("cor = ?1 and acessivelFrontend = true order by id", cor);
    }

    public PanacheQuery<Peca> findByTipo(TipoPeca tipo) {
        return find("tipo = ?1 and acessivelFrontend = true order by id", tipo);
    }

    public PanacheQuery<Peca> findByMaterial(Long materialId) {
        return find("material.id = ?1 and acessivelFrontend = true order by id", materialId);
    }
}
