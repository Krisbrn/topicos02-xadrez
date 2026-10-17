package br.unitins.tp1.xadrez.e.comerce.repository;

import br.unitins.tp1.xadrez.e.comerce.model.Cliente;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class ClienteRepository implements PanacheRepository<Cliente> {
    public Cliente findByCpf(String cpf) {
        return find("cpf", cpf).firstResult();
    }

    public Cliente findByEmail(String email) {
        return find("email", email).firstResult();
    }
}
