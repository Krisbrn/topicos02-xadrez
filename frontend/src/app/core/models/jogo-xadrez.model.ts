import { KitPecaResponseDTO } from './kit-peca.model';
import { TabuleiroResponseDTO } from './tabuleiro.model';
import { RelogioResponseDTO } from './relogio.model';

export interface JogoXadrezRequestDTO {
  nome: string;
  preco: number;
  descricao: string;
  estoqueDisponivel: number;
  kitPecaId: number;
  tabuleiroId: number;
  relogioId?: number | null;
}

export interface JogoXadrezResponseDTO {
  id: number;
  nome: string;
  preco: number;
  custoProducao: number;
  descricao: string;
  estoqueDisponivel: number;
  kitPeca: KitPecaResponseDTO;
  tabuleiro: TabuleiroResponseDTO;
  relogio?: RelogioResponseDTO | null;
  imagemUrl?: string | null;
  dataCadastro: string;
}

// Compatibilidade retroativa para tipagem flexível se necessário
export type JogoXadrez = JogoXadrezResponseDTO;
