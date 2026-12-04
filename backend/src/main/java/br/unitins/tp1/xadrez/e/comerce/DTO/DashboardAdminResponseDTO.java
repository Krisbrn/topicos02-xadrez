package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;

public record DashboardAdminResponseDTO(
        int periodoDias,
        ResumoKpisDTO kpis,
        List<StatusCountDTO> pedidosPorStatus,
        List<ReceitaDiariaDTO> receitaPorDia,
        List<TopJogoDTO> topJogosVendidos,
        List<EstoqueAlertaDTO> alertasEstoque,
        List<PedidoRecenteDTO> pedidosRecentes) {

    public record ResumoKpisDTO(
            BigDecimal receitaConfirmada,
            BigDecimal ticketMedio,
            long totalPedidosPeriodo,
            long pedidosAguardandoPagamento,
            long pedidosProntosParaEnvio,
            long pedidosEmEntrega,
            long pedidosEntreguesPeriodo,
            long totalClientes,
            long totalJogosAtivos,
            long jogosEstoqueBaixo,
            long jogosEsgotados,
            long cuponsAtivos,
            long totalAvaliacoesAtivas,
            double mediaAvaliacoes) {
    }

    public record StatusCountDTO(
            PedidoStatus status,
            long quantidade,
            BigDecimal valorTotal) {
    }

    public record ReceitaDiariaDTO(
            LocalDate data,
            long pedidos,
            BigDecimal receita) {
    }

    public record TopJogoDTO(
            Long jogoId,
            String nome,
            String imagemUrl,
            long unidadesVendidas,
            BigDecimal receitaTotal,
            int estoqueDisponivel) {
    }

    public record EstoqueAlertaDTO(
            Long jogoId,
            String nome,
            String imagemUrl,
            int estoqueDisponivel,
            BigDecimal preco) {
    }

    public record PedidoRecenteDTO(
            Long id,
            String clienteNome,
            String clienteEmail,
            PedidoStatus status,
            BigDecimal valorTotal,
            int totalUnidades,
            LocalDateTime dataCadastro) {
    }
}
