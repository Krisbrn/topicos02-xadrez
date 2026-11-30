import { KitPecaResponseDTO } from './kit-peca.model';
import { TabuleiroResponseDTO } from './tabuleiro.model';
import { RelogioResponseDTO } from './relogio.model';
import { TemaResumoDTO } from './tema.model';

export interface JogoXadrezRequestDTO {
  nome: string;
  preco: number;
  descricao: string;
  estoqueDisponivel: number;
  kitPecaId: number;
  tabuleiroId: number;
  relogioId?: number | null;
  temaId?: number | null;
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
  tema?: TemaResumoDTO | null;
  imagemUrl?: string | null;
  acessivelFrontend?: boolean;
  dataCadastro: string;
}

export type JogoXadrez = JogoXadrezResponseDTO;
