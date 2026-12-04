import { PedidoStatus } from './pedido.model';

export interface ResumoKpisDTO {
  receitaConfirmada: number;
  ticketMedio: number;
  totalPedidosPeriodo: number;
  pedidosAguardandoPagamento: number;
  pedidosProntosParaEnvio: number;
  pedidosEmEntrega: number;
  pedidosEntreguesPeriodo: number;
  totalClientes: number;
  totalJogosAtivos: number;
  jogosEstoqueBaixo: number;
  jogosEsgotados: number;
  cuponsAtivos: number;
  totalAvaliacoesAtivas: number;
  mediaAvaliacoes: number;
}

export interface StatusCountDTO {
  status: PedidoStatus;
  quantidade: number;
  valorTotal: number;
}

export interface ReceitaDiariaDTO {
  data: string;
  pedidos: number;
  receita: number;
}

export interface TopJogoDTO {
  jogoId: number;
  nome: string;
  imagemUrl?: string | null;
  unidadesVendidas: number;
  receitaTotal: number;
  estoqueDisponivel: number;
}

export interface EstoqueAlertaDTO {
  jogoId: number;
  nome: string;
  imagemUrl?: string | null;
  estoqueDisponivel: number;
  preco: number;
}

export interface PedidoRecenteDTO {
  id: number;
  clienteNome?: string | null;
  clienteEmail?: string | null;
  status: PedidoStatus;
  valorTotal: number;
  totalUnidades: number;
  dataCadastro?: string | null;
}

export interface DashboardAdminResponseDTO {
  periodoDias: number;
  kpis: ResumoKpisDTO;
  pedidosPorStatus: StatusCountDTO[];
  receitaPorDia: ReceitaDiariaDTO[];
  topJogosVendidos: TopJogoDTO[];
  alertasEstoque: EstoqueAlertaDTO[];
  pedidosRecentes: PedidoRecenteDTO[];
}
