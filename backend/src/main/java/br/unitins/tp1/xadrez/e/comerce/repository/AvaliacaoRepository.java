package br.unitins.tp1.xadrez.e.comerce.repository;

import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import br.unitins.tp1.xadrez.e.comerce.model.Avaliacao;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import jakarta.persistence.TypedQuery;

@ApplicationScoped
public class AvaliacaoRepository implements PanacheRepository<Avaliacao> {

    public record JogoAvaliacaoStats(double mediaEstrelas, long totalAvaliacoes) {
    }

    @Inject
    EntityManager entityManager;

    public Avaliacao findByUsuarioAndJogo(Long usuarioId, Long jogoId) {
        return find(
                "SELECT DISTINCT a FROM Avaliacao a LEFT JOIN FETCH a.imagens LEFT JOIN FETCH a.usuario LEFT JOIN FETCH a.jogo WHERE a.usuario.id = ?1 AND a.jogo.id = ?2",
                usuarioId, jogoId)
                .firstResult();
    }

    public Avaliacao findAtivaByUsuarioAndJogo(Long usuarioId, Long jogoId) {
        return find(
                "SELECT DISTINCT a FROM Avaliacao a LEFT JOIN FETCH a.imagens LEFT JOIN FETCH a.usuario LEFT JOIN FETCH a.jogo WHERE a.usuario.id = ?1 AND a.jogo.id = ?2 AND a.acessivelFrontend = true",
                usuarioId, jogoId)
                .firstResult();
    }

    public Avaliacao findByIdWithDetails(Long id) {
        return find(
                "SELECT DISTINCT a FROM Avaliacao a LEFT JOIN FETCH a.imagens LEFT JOIN FETCH a.usuario LEFT JOIN FETCH a.jogo LEFT JOIN FETCH a.pedido WHERE a.id = ?1",
                id)
                .firstResult();
    }

    public List<Avaliacao> findAtivasByUsuario(Long usuarioId) {
        return find(
                "SELECT DISTINCT a FROM Avaliacao a LEFT JOIN FETCH a.imagens LEFT JOIN FETCH a.jogo LEFT JOIN FETCH a.pedido WHERE a.usuario.id = ?1 AND a.acessivelFrontend = true ORDER BY a.dataCadastro DESC",
                usuarioId)
                .list();
    }

    public List<Avaliacao> findPageByJogo(Long jogoId, Integer nota, Boolean comFotos, String ordenarPor, int page, int size) {
        StringBuilder jpql = new StringBuilder(
                "SELECT a.id FROM Avaliacao a WHERE a.jogo.id = :jogoId AND a.acessivelFrontend = true");
        if (nota != null) {
            jpql.append(" AND a.nota = :nota");
        }
        if (Boolean.TRUE.equals(comFotos)) {
            jpql.append(" AND EXISTS (SELECT 1 FROM AvaliacaoImagem img WHERE img.avaliacao = a)");
        }
        jpql.append(" ORDER BY ").append(resolveOrderClause(ordenarPor));

        TypedQuery<Long> idQuery = entityManager.createQuery(jpql.toString(), Long.class)
                .setParameter("jogoId", jogoId);
        if (nota != null) {
            idQuery.setParameter("nota", nota);
        }

        List<Long> ids = idQuery
                .setFirstResult(page * size)
                .setMaxResults(size)
                .getResultList();

        if (ids.isEmpty()) {
            return List.of();
        }

        List<Avaliacao> loaded = find(
                "SELECT DISTINCT a FROM Avaliacao a LEFT JOIN FETCH a.imagens LEFT JOIN FETCH a.usuario LEFT JOIN FETCH a.jogo WHERE a.id IN ?1",
                ids)
                .list();

        Map<Long, Avaliacao> byId = new HashMap<>(loaded.size());
        for (Avaliacao av : loaded) {
            byId.put(av.getId(), av);
        }
        return ids.stream().map(byId::get).filter(a -> a != null).toList();
    }

    public long countByJogo(Long jogoId, Integer nota, Boolean comFotos) {
        StringBuilder jpql = new StringBuilder(
                "SELECT COUNT(a) FROM Avaliacao a WHERE a.jogo.id = :jogoId AND a.acessivelFrontend = true");
        if (nota != null) {
            jpql.append(" AND a.nota = :nota");
        }
        if (Boolean.TRUE.equals(comFotos)) {
            jpql.append(" AND EXISTS (SELECT 1 FROM AvaliacaoImagem img WHERE img.avaliacao = a)");
        }

        TypedQuery<Long> query = entityManager.createQuery(jpql.toString(), Long.class)
                .setParameter("jogoId", jogoId);
        if (nota != null) {
            query.setParameter("nota", nota);
        }
        return query.getSingleResult();
    }

    public Map<Integer, Long> countDistribuicaoByJogo(Long jogoId) {
        List<Object[]> rows = entityManager.createQuery(
                "SELECT a.nota, COUNT(a) FROM Avaliacao a WHERE a.jogo.id = :jogoId AND a.acessivelFrontend = true GROUP BY a.nota",
                Object[].class)
                .setParameter("jogoId", jogoId)
                .getResultList();

        Map<Integer, Long> result = new HashMap<>();
        for (Object[] row : rows) {
            if (row[0] != null && row[1] != null) {
                result.put(((Number) row[0]).intValue(), ((Number) row[1]).longValue());
            }
        }
        return result;
    }

    public long countComFotosByJogo(Long jogoId) {
        return entityManager.createQuery(
                "SELECT COUNT(a) FROM Avaliacao a WHERE a.jogo.id = :jogoId AND a.acessivelFrontend = true AND EXISTS (SELECT 1 FROM AvaliacaoImagem img WHERE img.avaliacao = a)",
                Long.class)
                .setParameter("jogoId", jogoId)
                .getSingleResult();
    }

    public Map<Long, JogoAvaliacaoStats> statsByJogoIds(Collection<Long> jogoIds) {
        if (jogoIds == null || jogoIds.isEmpty()) {
            return Map.of();
        }
        List<Object[]> rows = entityManager.createQuery(
                "SELECT a.jogo.id, AVG(a.nota), COUNT(a) FROM Avaliacao a WHERE a.jogo.id IN :jogoIds AND a.acessivelFrontend = true GROUP BY a.jogo.id",
                Object[].class)
                .setParameter("jogoIds", jogoIds)
                .getResultList();

        Map<Long, JogoAvaliacaoStats> map = new HashMap<>(rows.size());
        for (Object[] row : rows) {
            Long id = ((Number) row[0]).longValue();
            double avg = row[1] != null ? Math.round(((Number) row[1]).doubleValue() * 10.0) / 10.0 : 0.0;
            long total = row[2] != null ? ((Number) row[2]).longValue() : 0L;
            map.put(id, new JogoAvaliacaoStats(avg, total));
        }
        return map;
    }

    public List<Avaliacao> findPageAdmin(Long jogoId, Integer nota, Boolean apenasAtivas, int page, int size) {
        StringBuilder jpql = new StringBuilder("SELECT a.id FROM Avaliacao a WHERE 1=1");
        if (jogoId != null) {
            jpql.append(" AND a.jogo.id = :jogoId");
        }
        if (nota != null) {
            jpql.append(" AND a.nota = :nota");
        }
        if (Boolean.TRUE.equals(apenasAtivas)) {
            jpql.append(" AND a.acessivelFrontend = true");
        }
        jpql.append(" ORDER BY a.dataCadastro DESC, a.id DESC");

        TypedQuery<Long> idQuery = entityManager.createQuery(jpql.toString(), Long.class);
        if (jogoId != null) {
            idQuery.setParameter("jogoId", jogoId);
        }
        if (nota != null) {
            idQuery.setParameter("nota", nota);
        }

        List<Long> ids = idQuery
                .setFirstResult(page * size)
                .setMaxResults(size)
                .getResultList();

        if (ids.isEmpty()) {
            return List.of();
        }

        List<Avaliacao> loaded = find(
                "SELECT DISTINCT a FROM Avaliacao a LEFT JOIN FETCH a.imagens LEFT JOIN FETCH a.usuario LEFT JOIN FETCH a.jogo LEFT JOIN FETCH a.pedido WHERE a.id IN ?1",
                ids)
                .list();

        Map<Long, Avaliacao> byId = new HashMap<>(loaded.size());
        for (Avaliacao av : loaded) {
            byId.put(av.getId(), av);
        }
        return ids.stream().map(byId::get).filter(a -> a != null).toList();
    }

    public long countAdmin(Long jogoId, Integer nota, Boolean apenasAtivas) {
        StringBuilder jpql = new StringBuilder("SELECT COUNT(a) FROM Avaliacao a WHERE 1=1");
        if (jogoId != null) {
            jpql.append(" AND a.jogo.id = :jogoId");
        }
        if (nota != null) {
            jpql.append(" AND a.nota = :nota");
        }
        if (Boolean.TRUE.equals(apenasAtivas)) {
            jpql.append(" AND a.acessivelFrontend = true");
        }
        TypedQuery<Long> query = entityManager.createQuery(jpql.toString(), Long.class);
        if (jogoId != null) {
            query.setParameter("jogoId", jogoId);
        }
        if (nota != null) {
            query.setParameter("nota", nota);
        }
        return query.getSingleResult();
    }

    private String resolveOrderClause(String ordenarPor) {
        if (ordenarPor == null) {
            return "a.dataCadastro DESC, a.id DESC";
        }
        return switch (ordenarPor.trim().toUpperCase()) {
            case "MAIOR_NOTA" -> "a.nota DESC, a.dataCadastro DESC, a.id DESC";
            case "MENOR_NOTA" -> "a.nota ASC, a.dataCadastro DESC, a.id DESC";
            default -> "a.dataCadastro DESC, a.id DESC";
        };
    }
}
