export type TipoCupomDesconto = 'FIXO' | 'PERCENTUAL' | 'FRETEGRATIS';

export interface CupomDescontoRequestDTO {
  codigo: string;
  tipo: TipoCupomDesconto;
  dataValidade: string;
  ativo: boolean;
  usoMaximo: number;
  porUsuario: boolean;
  valor: number;
}

export interface CupomDescontoResponseDTO {
  id: number;
  codigo: string;
  tipo: TipoCupomDesconto;
  dataValidade: string;
  ativo: boolean;
  usoMaximo: number;
  usosRealizados: number;
  porUsuario: boolean;
  valor: number;
  dataCadastro: string;
}

