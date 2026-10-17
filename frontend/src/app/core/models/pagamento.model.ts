export type PagamentoStatus = 'PENDENTE' | 'AUTORIZADO' | 'RECUSADO' | 'ESTORNADO';

export interface PagamentoResponseDTO {
  id: number;
  pedidoId: number;
  tipo: string;
  status: PagamentoStatus;
  identificadorTransacao?: string;
  valor: number;
  dataConfirmacao?: string | null;
  chavePix?: string | null;
  bandeira?: string | null;
  parcelas?: number | null;
  nomeTitular?: string | null;
  ultimosDigitos?: string | null;
  banco?: string | null;
  linhaDigitavel?: string | null;
  dataVencimento?: string | null;
  dataCadastro: string;
}

export interface PagamentoPageResult {
  items: PagamentoResponseDTO[];
  totalCount: number;
  page: number;
  pageSize: number;
}

