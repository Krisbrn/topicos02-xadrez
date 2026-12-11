import { TipoCupomDesconto } from '../models/cupom.model';

export interface CupomDestaque {
  codigo: string;
  tipo: TipoCupomDesconto;
  valor: number;
  dataValidade: string;
  porUsuario: boolean;
  destaqueLabel: string;
  condicaoLabel: string;
  badge?: string;
}

/**
 * Cupons promocionais exibidos no Hero Banner da página inicial.
 * Os códigos abaixo correspondem a registros reais e vigentes do seed (import.sql),
 * permitindo uso imediato no checkout sem depender de endpoint público nesta fase.
 */
export const CUPONS_DESTAQUE: readonly CupomDestaque[] = [
  {
    codigo: 'DESC_PERC_20',
    tipo: 'PERCENTUAL',
    valor: 20,
    dataValidade: '2026-12-31',
    porUsuario: true,
    destaqueLabel: '20% OFF',
    condicaoLabel: '1 uso por cliente no checkout',
    badge: 'Mais vantajoso'
  },
  {
    codigo: 'DESC_FIXO_50',
    tipo: 'FIXO',
    valor: 50,
    dataValidade: '2026-12-31',
    porUsuario: false,
    destaqueLabel: 'R$ 50 OFF',
    condicaoLabel: 'Desconto direto no pedido',
    badge: 'Oferta relâmpago'
  },
  {
    codigo: 'CUPOM_FRETE',
    tipo: 'FRETEGRATIS',
    valor: 0,
    dataValidade: '2026-12-31',
    porUsuario: false,
    destaqueLabel: 'FRETE GRÁTIS',
    condicaoLabel: 'Válido em compras de qualquer valor',
    badge: 'Entrega grátis'
  }
];
