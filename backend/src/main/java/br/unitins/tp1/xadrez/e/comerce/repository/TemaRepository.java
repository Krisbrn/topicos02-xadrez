package br.unitins.tp1.xadrez.e.comerce.repository;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.model.Tema;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class TemaRepository implements PanacheRepository<Tema> {

    public List<Tema> findAcessiveisOrdered() {
        return list("acessivelFrontend = true order by ordemExibicao asc, nome asc");
    }

    public List<Tema> findAllIncludingDeletedOrdered() {
        return list("order by acessivelFrontend desc, ordemExibicao asc, nome asc");
    }

    public List<Tema> findVitrineAtivosOrdered() {
        return list("acessivelFrontend = true and ativo = true order by ordemExibicao asc, nome asc");
    }

    public Tema findAcessivelById(Long id) {
        return find("id = ?1 and acessivelFrontend = true", id).firstResult();
    }

    public Tema findVitrineBySlug(String slug) {
        return find("lower(slug) = lower(?1) and acessivelFrontend = true and ativo = true", slug).firstResult();
    }

    public Tema findBySlugAny(String slug) {
        return find("lower(slug) = lower(?1)", slug).firstResult();
    }

    public Tema findByNomeAny(String nome) {
        return find("lower(nome) = lower(?1)", nome).firstResult();
    }
}
