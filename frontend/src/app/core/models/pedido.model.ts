export type PedidoStatus =
  | 'AGUARDANDO_PAGAMENTO'
  | 'PAGO'
  | 'ENVIADO_PARA_ENTREGA'
  | 'ENTREGUE'
  | 'CANCELADO'
  | 'ESTORNADO';

export interface EnderecoPedidoResponseDTO {
  rua: string;
  numero: string;
  complemento?: string;
  cep: string;
  cidade: string;
  estado: string;
  bairro: string;
}

export interface PedidoItemResponseDTO {
  id: number;
  jogoId: number;
  jogoNome: string;
  quantidade: number;
  precoUnitario: number;
  totalItem: number;
}

export interface PedidoResponseDTO {
  id: number;
  usuarioId: number;
  usuarioEmail: string;
  status: PedidoStatus;
  cupomId?: number | null;
  subtotal: number;
  desconto: number;
  frete: number;
  taxas?: number;
  valorTotal: number;
  endereco: EnderecoPedidoResponseDTO;
  items: PedidoItemResponseDTO[];
  dataCadastro: string;
}

