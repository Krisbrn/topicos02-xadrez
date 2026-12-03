package br.unitins.tp1.xadrez.e.comerce.repository;

import br.unitins.tp1.xadrez.e.comerce.model.AvaliacaoImagem;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class AvaliacaoImagemRepository implements PanacheRepository<AvaliacaoImagem> {

    public AvaliacaoImagem findPublicById(Long imagemId) {
        return find(
                "SELECT img FROM AvaliacaoImagem img JOIN FETCH img.avaliacao a WHERE img.id = ?1 AND a.acessivelFrontend = true",
                imagemId)
                .firstResult();
    }
}
