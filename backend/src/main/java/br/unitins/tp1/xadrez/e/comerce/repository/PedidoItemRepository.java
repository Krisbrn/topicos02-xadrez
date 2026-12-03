package br.unitins.tp1.xadrez.e.comerce.repository;

import java.util.Collection;
import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoItem;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;

@ApplicationScoped
public class PedidoItemRepository implements PanacheRepository<PedidoItem> {

    @Inject
    EntityManager entityManager;

    public Pedido findPedidoMaisRecenteElegivel(Long usuarioId, Long jogoId, Collection<PedidoStatus> statusElegiveis) {
        if (usuarioId == null || jogoId == null || statusElegiveis == null || statusElegiveis.isEmpty()) {
            return null;
        }
        List<Pedido> pedidos = entityManager.createQuery(
                "SELECT pi.pedido FROM PedidoItem pi WHERE pi.pedido.usuario.id = :usuarioId AND pi.jogo.id = :jogoId AND pi.pedido.status IN :status ORDER BY pi.pedido.dataCadastro DESC, pi.pedido.id DESC",
                Pedido.class)
                .setParameter("usuarioId", usuarioId)
                .setParameter("jogoId", jogoId)
                .setParameter("status", statusElegiveis)
                .setMaxResults(1)
                .getResultList();
        return pedidos.isEmpty() ? null : pedidos.get(0);
    }
}
