package br.unitins.tp1.xadrez.e.comerce.repository;

import br.unitins.tp1.xadrez.e.comerce.model.Tabuleiro;
import io.quarkus.hibernate.orm.panache.PanacheQuery;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class TabuleiroRepository implements PanacheRepository<Tabuleiro> {

    public PanacheQuery<Tabuleiro> findAllAcessiveis() {
        return find("acessivelFrontend = true order by id");
    }

    public Tabuleiro findAcessivelById(Long id) {
        return find("id = ?1 and acessivelFrontend = true", id).firstResult();
    }

    public PanacheQuery<Tabuleiro> findByTamanho(String tamanho) {
        return find("UPPER(tamanho) LIKE UPPER(?1) and acessivelFrontend = true order by id", "%" + tamanho + "%");
    }

    public PanacheQuery<Tabuleiro> findByMaterial(Long materialId) {
        return find("material.id = ?1 and acessivelFrontend = true order by id", materialId);
    }
}
