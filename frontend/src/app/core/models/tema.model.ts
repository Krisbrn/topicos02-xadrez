export interface TemaResumoDTO {
  id: number;
  nome: string;
  slug: string;
  corDestaque?: string | null;
}

export interface TemaClienteDTO {
  id: number;
  nome: string;
  slug: string;
  descricao?: string | null;
  corDestaque?: string | null;
  ordemExibicao: number;
  imagemUrl?: string | null;
}

export interface TemaRequestDTO {
  nome: string;
  slug?: string | null;
  descricao?: string | null;
  corDestaque?: string | null;
  ativo?: boolean;
  ordemExibicao?: number;
}

export interface TemaResponseDTO {
  id: number;
  nome: string;
  slug: string;
  descricao?: string | null;
  corDestaque?: string | null;
  ativo: boolean;
  ordemExibicao: number;
  acessivelFrontend: boolean;
  dataExclusao?: string | null;
  imagemUrl?: string | null;
  dataCadastro: string;
}
