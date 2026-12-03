import { TemaResumoDTO } from './tema.model';

export interface FabricanteClienteDTO {
  id: number;
  nome: string;
}

export interface MaterialClienteDTO {
  id: number;
  nome: string;
}

export interface PecaClienteDTO {
  id: number;
  cor: string;
  tipo: string;
  material?: MaterialClienteDTO | null;
  diametroCm: number;
  alturaCm: number;
  personagem?: string | null;
  tema?: TemaResumoDTO | null;
  imagemUrl?: string | null;
}

export interface ItemKitClienteDTO {
  id: number;
  peca: PecaClienteDTO;
  quantidade: number;
}

export interface KitPecaClienteDTO {
  id: number;
  nome?: string | null;
  itens: ItemKitClienteDTO[];
  fabricante?: FabricanteClienteDTO | null;
  tema?: TemaResumoDTO | null;
  imagemUrl?: string | null;
}

export interface TabuleiroClienteDTO {
  id: number;
  tamanho: string;
  nomeTematico?: string | null;
  material?: MaterialClienteDTO | null;
  fabricante?: FabricanteClienteDTO | null;
  tema?: TemaResumoDTO | null;
  imagemUrl?: string | null;
}

export interface RelogioDigitalClienteDTO {
  incremento?: number | null;
  displayDuplo?: boolean | null;
  temBuzzer?: boolean | null;
  modoTempo?: string[] | null;
}

export interface RelogioAnalogicoClienteDTO {
  temBandeira?: boolean | null;
  necessitaPilha?: boolean | null;
  mecanismo?: string | null;
}

export interface RelogioClienteDTO {
  id: number;
  modelo: string;
  dimensoes: string;
  fabricante?: FabricanteClienteDTO | null;
  relogioDigital?: RelogioDigitalClienteDTO | null;
  relogioAnalogico?: RelogioAnalogicoClienteDTO | null;
  imagemUrl?: string | null;
}

export interface JogoXadrezClienteDTO {
  id: number;
  nome: string;
  preco: number;
  descricao: string;
  estoqueDisponivel?: number;
  kitPeca?: KitPecaClienteDTO | null;
  tabuleiro?: TabuleiroClienteDTO | null;
  relogio?: RelogioClienteDTO | null;
  tema?: TemaResumoDTO | null;
  imagemUrl?: string | null;
  mediaAvaliacoes?: number;
  totalAvaliacoes?: number;
}
