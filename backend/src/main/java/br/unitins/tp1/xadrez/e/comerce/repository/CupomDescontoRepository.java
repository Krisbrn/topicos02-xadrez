package br.unitins.tp1.xadrez.e.comerce.repository;

import br.unitins.tp1.xadrez.e.comerce.model.CupomDesconto;
import io.quarkus.hibernate.orm.panache.PanacheQuery;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class CupomDescontoRepository implements PanacheRepository<CupomDesconto> {

    public PanacheQuery<CupomDesconto> findAllAcessiveis() {
        return find("acessivelFrontend = true order by id");
    }

    public CupomDesconto findAcessivelById(Long id) {
        return find("id = ?1 and acessivelFrontend = true", id).firstResult();
    }

    public CupomDesconto findAcessivelByCodigo(String codigo) {
        return find("codigo = ?1 and acessivelFrontend = true", codigo).firstResult();
    }
}
