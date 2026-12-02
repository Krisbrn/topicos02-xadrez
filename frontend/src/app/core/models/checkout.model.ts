import { CarrinhoResponseDTO } from './carrinho.model';
import { PedidoResponseDTO } from './pedido.model';
import { PagamentoResponseDTO } from './pagamento.model';

export interface EnderecoDTO {
  id: number;
  rua: string;
  numero: string;
  complemento?: string | null;
  cep: string;
  cidade: string;
  estado: string;
  bairro: string;
  dataCadastro?: string;
}

export interface EnderecoRequestDTO {
  rua: string;
  numero: string;
  complemento?: string | null;
  cep: string;
  cidade: string;
  estado: string;
  bairro: string;
}

export interface MePerfilDTO {
  id: number;
  email: string;
  keycloakId?: string | null;
  nome?: string | null;
  telefone?: string | null;
  cpf?: string | null;
  cadastroCompleto: boolean;
  enderecos: EnderecoDTO[];
  dataCadastro?: string;
}

export interface UsuarioPerfilUpdateDTO {
  nome: string;
  cpf: string;
  telefone: string;
}

export interface PagamentoPixPayload {
  tipo: 'PIX';
}

export interface PagamentoBoletoPayload {
  tipo: 'BOLETO';
}

export interface PagamentoCartaoCreditoPayload {
  tipo: 'CARTAO_CREDITO';
  bandeira: string;
  parcelas: number;
  nomeTitular: string;
  numeroCartao: string;
  cvv: string;
}

export interface PagamentoCartaoDebitoPayload {
  tipo: 'CARTAO_DEBITO';
  banco: string;
  nomeTitular: string;
  numeroCartao: string;
  cvv: string;
}

export type PagamentoPayload =
  | PagamentoPixPayload
  | PagamentoBoletoPayload
  | PagamentoCartaoCreditoPayload
  | PagamentoCartaoDebitoPayload;

export interface CheckoutPreviewDTO {
  carrinho: CarrinhoResponseDTO;
  subtotal: number;
  desconto: number;
  frete: number;
  taxas: number;
  valorTotal: number;
  cupomCodigo?: string | null;
  cupomTipo?: string | null;
  cupomAplicado: boolean;
  cadastroCompleto: boolean;
  prontoParaFinalizar: boolean;
}

export interface CheckoutRequestDTO {
  enderecoId: number;
  cupomCodigo?: string | null;
  pagamento: PagamentoPayload;
}

export interface CheckoutResponseDTO {
  pedido: PedidoResponseDTO;
  pagamento: PagamentoResponseDTO;
}
