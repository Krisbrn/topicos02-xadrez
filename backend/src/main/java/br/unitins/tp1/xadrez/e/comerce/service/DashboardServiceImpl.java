package br.unitins.tp1.xadrez.e.comerce.service;

import br.unitins.tp1.xadrez.e.comerce.util.ImageUrlUtil;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import br.unitins.tp1.xadrez.e.comerce.DTO.DashboardAdminResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.DashboardAdminResponseDTO.EstoqueAlertaDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.DashboardAdminResponseDTO.PedidoRecenteDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.DashboardAdminResponseDTO.ReceitaDiariaDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.DashboardAdminResponseDTO.ResumoKpisDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.DashboardAdminResponseDTO.StatusCountDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.DashboardAdminResponseDTO.TopJogoDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.JogoXadrezMapper;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoItem;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.repository.AvaliacaoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.CupomDescontoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.JogoXadrezRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.UsuarioRepository;
import br.unitins.tp1.xadrez.e.comerce.util.MoneyUtil;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;

@ApplicationScoped
public class DashboardServiceImpl implements DashboardService {

    private static final int LIMITE_ESTOQUE_BAIXO = 5;
    private static final int MAX_TOP_JOGOS = 5;
    private static final int MAX_ALERTAS_ESTOQUE = 8;
    private static final int MAX_PEDIDOS_RECENTES = 6;
    private static final Set<PedidoStatus> STATUS_RECEITA_CONFIRMADA = Set.of(
            PedidoStatus.PAGO,
            PedidoStatus.ENVIADO_PARA_ENTREGA,
            PedidoStatus.ENTREGUE);

    @Inject
    EntityManager entityManager;

    @Inject
    PedidoRepository pedidoRepository;

    @Inject
    JogoXadrezRepository jogoRepository;

    @Inject
    UsuarioRepository usuarioRepository;

    @Inject
    CupomDescontoRepository cupomRepository;

    @Inject
    AvaliacaoRepository avaliacaoRepository;

    @Override
    public DashboardAdminResponseDTO obterResumo(int dias) {
        int periodoDias = normalizarPeriodo(dias);
        LocalDate hoje = LocalDate.now();
        LocalDate dataInicio = hoje.minusDays(periodoDias - 1L);
        LocalDateTime inicioPeriodo = dataInicio.atStartOfDay();

        // 1. Projeção enxuta dos pedidos no período para KPIs, distribuição por status e série diária
        List<Object[]> pedidosPeriodo = entityManager.createQuery(
                "SELECT p.dataCadastro, p.status, p.valorTotal FROM Pedido p WHERE p.dataCadastro >= :inicio",
                Object[].class)
                .setParameter("inicio", inicioPeriodo)
                .getResultList();

        BigDecimal receitaConfirmada = BigDecimal.ZERO;
        long pedidosConfirmados = 0L;
        long pedidosEntreguesPeriodo = 0L;

        Map<PedidoStatus, Long> qtdPorStatus = new EnumMap<>(PedidoStatus.class);
        Map<PedidoStatus, BigDecimal> valorPorStatus = new EnumMap<>(PedidoStatus.class);
        for (PedidoStatus st : PedidoStatus.values()) {
            qtdPorStatus.put(st, 0L);
            valorPorStatus.put(st, BigDecimal.ZERO);
        }

        // Série diária inicializada com todos os dias do período (0 nos dias sem venda)
        Map<LocalDate, Long> pedidosDiaMap = new LinkedHashMap<>();
        Map<LocalDate, BigDecimal> receitaDiaMap = new LinkedHashMap<>();
        for (int i = 0; i < periodoDias; i++) {
            LocalDate dia = dataInicio.plusDays(i);
            pedidosDiaMap.put(dia, 0L);
            receitaDiaMap.put(dia, BigDecimal.ZERO);
        }

        for (Object[] row : pedidosPeriodo) {
            LocalDateTime dataCadastro = (LocalDateTime) row[0];
            PedidoStatus status = (PedidoStatus) row[1];
            BigDecimal valor = row[2] != null ? (BigDecimal) row[2] : BigDecimal.ZERO;

            if (status != null) {
                qtdPorStatus.merge(status, 1L, Long::sum);
                valorPorStatus.merge(status, valor, BigDecimal::add);

                if (STATUS_RECEITA_CONFIRMADA.contains(status)) {
                    receitaConfirmada = receitaConfirmada.add(valor);
                    pedidosConfirmados++;

                    if (dataCadastro != null) {
                        LocalDate dia = dataCadastro.toLocalDate();
                        if (receitaDiaMap.containsKey(dia)) {
                            pedidosDiaMap.merge(dia, 1L, Long::sum);
                            receitaDiaMap.merge(dia, valor, BigDecimal::add);
                        }
                    }
                }
                if (status == PedidoStatus.ENTREGUE) {
                    pedidosEntreguesPeriodo++;
                }
            }
        }

        BigDecimal ticketMedio = pedidosConfirmados > 0
                ? MoneyUtil.scale(receitaConfirmada.divide(BigDecimal.valueOf(pedidosConfirmados), 4, RoundingMode.HALF_UP))
                : MoneyUtil.scale(BigDecimal.ZERO);

        // 2. Contagens operacionais globais (ações pendentes do admin independentemente do período)
        long aguardandoPagamento = pedidoRepository.count("status = ?1", PedidoStatus.AGUARDANDO_PAGAMENTO);
        long prontosParaEnvio = pedidoRepository.count("status = ?1", PedidoStatus.PAGO);
        long emEntrega = pedidoRepository.count("status = ?1", PedidoStatus.ENVIADO_PARA_ENTREGA);

        // 3. Saúde do catálogo, clientes, cupons e avaliações
        long totalClientes = usuarioRepository.count();
        long totalJogosAtivos = jogoRepository.count("acessivelFrontend = true");
        long jogosEstoqueBaixo = jogoRepository.count(
                "acessivelFrontend = true and estoqueDisponivel > 0 and estoqueDisponivel <= ?1",
                LIMITE_ESTOQUE_BAIXO);
        long jogosEsgotados = jogoRepository.count("acessivelFrontend = true and estoqueDisponivel <= 0");
        long cuponsAtivos = cupomRepository.count("ativo = true");

        Object[] avalStats = entityManager.createQuery(
                "SELECT COUNT(a), COALESCE(AVG(a.nota), 0.0) FROM Avaliacao a WHERE a.acessivelFrontend = true",
                Object[].class)
                .getSingleResult();
        long totalAvaliacoesAtivas = avalStats[0] != null ? ((Number) avalStats[0]).longValue() : 0L;
        double mediaBruta = avalStats[1] != null ? ((Number) avalStats[1]).doubleValue() : 0.0;
        double mediaAvaliacoes = Math.round(mediaBruta * 10.0) / 10.0;

        ResumoKpisDTO kpis = new ResumoKpisDTO(
                MoneyUtil.scale(receitaConfirmada),
                ticketMedio,
                pedidosPeriodo.size(),
                aguardandoPagamento,
                prontosParaEnvio,
                emEntrega,
                pedidosEntreguesPeriodo,
                totalClientes,
                totalJogosAtivos,
                jogosEstoqueBaixo,
                jogosEsgotados,
                cuponsAtivos,
                totalAvaliacoesAtivas,
                mediaAvaliacoes);

        List<StatusCountDTO> pedidosPorStatus = new ArrayList<>();
        for (PedidoStatus st : PedidoStatus.values()) {
            pedidosPorStatus.add(new StatusCountDTO(
                    st,
                    qtdPorStatus.get(st),
                    MoneyUtil.scale(valorPorStatus.get(st))));
        }

        List<ReceitaDiariaDTO> receitaPorDia = new ArrayList<>(periodoDias);
        for (LocalDate dia : receitaDiaMap.keySet()) {
            receitaPorDia.add(new ReceitaDiariaDTO(
                    dia,
                    pedidosDiaMap.get(dia),
                    MoneyUtil.scale(receitaDiaMap.get(dia))));
        }

        List<TopJogoDTO> topJogos = buscarTopJogos(inicioPeriodo);
        List<EstoqueAlertaDTO> alertasEstoque = buscarAlertasEstoque();
        List<PedidoRecenteDTO> pedidosRecentes = buscarPedidosRecentes();

        return new DashboardAdminResponseDTO(
                periodoDias,
                kpis,
                pedidosPorStatus,
                receitaPorDia,
                topJogos,
                alertasEstoque,
                pedidosRecentes);
    }

    private List<TopJogoDTO> buscarTopJogos(LocalDateTime inicioPeriodo) {
        List<Object[]> rows = entityManager.createQuery(
                """
                SELECT j.id, j.nome, j.imageKey, j.estoqueDisponivel,
                       SUM(i.quantidade),
                       SUM(i.precoUnitario * i.quantidade)
                FROM PedidoItem i
                JOIN i.pedido p
                JOIN i.jogo j
                WHERE p.dataCadastro >= :inicio
                  AND p.status IN :statusValidos
                GROUP BY j.id, j.nome, j.imageKey, j.estoqueDisponivel
                ORDER BY SUM(i.quantidade) DESC, SUM(i.precoUnitario * i.quantidade) DESC
                """,
                Object[].class)
                .setParameter("inicio", inicioPeriodo)
                .setParameter("statusValidos", STATUS_RECEITA_CONFIRMADA)
                .setMaxResults(MAX_TOP_JOGOS)
                .getResultList();

        List<TopJogoDTO> result = new ArrayList<>(rows.size());
        for (Object[] r : rows) {
            Long jogoId = (Long) r[0];
            String nome = (String) r[1];
            String imageKey = (String) r[2];
            int estoque = r[3] != null ? ((Number) r[3]).intValue() : 0;
            long unidades = r[4] != null ? ((Number) r[4]).longValue() : 0L;
            BigDecimal receita = r[5] != null ? MoneyUtil.scale((BigDecimal) r[5]) : MoneyUtil.scale(BigDecimal.ZERO);

            String imagemUrl = ImageUrlUtil.versionedUrl("/cliente/jogo-xadrez/" + jogoId + "/imagem", imageKey);

            result.add(new TopJogoDTO(jogoId, nome, imagemUrl, unidades, receita, estoque));
        }
        return result;
    }

    private List<EstoqueAlertaDTO> buscarAlertasEstoque() {
        List<JogoXadrez> jogos = entityManager.createQuery(
                """
                SELECT j FROM JogoXadrez j
                WHERE j.acessivelFrontend = true
                  AND j.estoqueDisponivel <= :limite
                ORDER BY j.estoqueDisponivel ASC, j.nome ASC
                """,
                JogoXadrez.class)
                .setParameter("limite", LIMITE_ESTOQUE_BAIXO)
                .setMaxResults(MAX_ALERTAS_ESTOQUE)
                .getResultList();

        return jogos.stream()
                .map(j -> new EstoqueAlertaDTO(
                        j.getId(),
                        j.getNome(),
                        JogoXadrezMapper.toImagemUrl(j),
                        j.getEstoqueDisponivel(),
                        MoneyUtil.scale(BigDecimal.valueOf(j.getPreco()))))
                .toList();
    }

    private List<PedidoRecenteDTO> buscarPedidosRecentes() {
        List<Long> ids = entityManager.createQuery(
                "SELECT p.id FROM Pedido p ORDER BY p.dataCadastro DESC, p.id DESC",
                Long.class)
                .setMaxResults(MAX_PEDIDOS_RECENTES)
                .getResultList();

        if (ids.isEmpty()) {
            return List.of();
        }

        List<Pedido> pedidos = entityManager.createQuery(
                """
                SELECT DISTINCT p FROM Pedido p
                LEFT JOIN FETCH p.usuario
                LEFT JOIN FETCH p.items
                WHERE p.id IN :ids
                ORDER BY p.dataCadastro DESC, p.id DESC
                """,
                Pedido.class)
                .setParameter("ids", ids)
                .getResultList();

        return pedidos.stream()
                .map(p -> {
                    int totalUnidades = p.getItems() == null
                            ? 0
                            : p.getItems().stream().mapToInt(PedidoItem::getQuantidade).sum();
                    String nome = p.getUsuario() != null ? p.getUsuario().getNome() : null;
                    String email = p.getUsuario() != null ? p.getUsuario().getEmail() : null;
                    return new PedidoRecenteDTO(
                            p.getId(),
                            nome,
                            email,
                            p.getStatus(),
                            MoneyUtil.scale(p.getValorTotal() != null ? p.getValorTotal() : BigDecimal.ZERO),
                            totalUnidades,
                            p.getDataCadastro());
                })
                .toList();
    }

    private int normalizarPeriodo(int dias) {
        if (dias <= 7) {
            return 7;
        }
        if (dias <= 30) {
            return 30;
        }
        if (dias <= 90) {
            return 90;
        }
        return 365;
    }
}
