package br.unitins.tp1.xadrez.e.comerce.repository;

import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import io.quarkus.hibernate.orm.panache.PanacheQuery;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class JogoXadrezRepository implements PanacheRepository<JogoXadrez> {

    public PanacheQuery<JogoXadrez> findAllAcessiveis() {
        return find("acessivelFrontend = true order by id");
    }

    public JogoXadrez findAcessivelById(Long id) {
        return find("id = ?1 and acessivelFrontend = true", id).firstResult();
    }

    public PanacheQuery<JogoXadrez> findByKitPeca(Long kitPecaId) {
        return find("kitPeca.id = ?1 and acessivelFrontend = true order by id", kitPecaId);
    }

    public PanacheQuery<JogoXadrez> findByTabuleiro(Long tabuleiroId) {
        return find("tabuleiro.id = ?1 and acessivelFrontend = true order by id", tabuleiroId);
    }

    public PanacheQuery<JogoXadrez> findByTemaSlug(String slug) {
        return find("lower(tema.slug) = lower(?1) and acessivelFrontend = true and tema.acessivelFrontend = true order by id", slug);
    }
}
