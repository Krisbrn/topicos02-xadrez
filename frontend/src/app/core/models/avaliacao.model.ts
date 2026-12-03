export type AvaliacaoOrdenacao = 'RECENTES' | 'MAIOR_NOTA' | 'MENOR_NOTA';

export interface AvaliacaoImagemDTO {
  id: number;
  url: string;
  contentType: string;
  tamanhoBytes: number;
  ordem: number;
}

export interface AvaliacaoResponseDTO {
  id: number;
  jogoId: number;
  jogoNome: string;
  pedidoId: number;
  autorNome: string;
  nota: number;
  titulo?: string | null;
  comentario?: string | null;
  compraVerificada: boolean;
  imagens: AvaliacaoImagemDTO[];
  dataCadastro: string;
  dataAtualizacao?: string | null;
}

export interface AvaliacaoAdminResponseDTO {
  id: number;
  jogoId: number;
  jogoNome: string;
  pedidoId: number;
  usuarioId: number;
  usuarioNome?: string | null;
  usuarioEmail?: string | null;
  nota: number;
  titulo?: string | null;
  comentario?: string | null;
  compraVerificada: boolean;
  acessivelFrontend: boolean;
  imagens: AvaliacaoImagemDTO[];
  dataCadastro: string;
  dataExclusao?: string | null;
}

export interface DistribuicaoNotaDTO {
  nota: number;
  quantidade: number;
  percentual: number;
}

export interface AvaliacaoResumoDTO {
  jogoId: number;
  mediaEstrelas: number;
  totalAvaliacoes: number;
  totalComFotos: number;
  distribuicao: DistribuicaoNotaDTO[];
}

export interface AvaliacaoPaginaDTO<T> {
  items: T[];
  totalElements: number;
  page: number;
  size: number;
  totalPages: number;
}

export interface AvaliacaoElegibilidadeDTO {
  jogoId: number;
  podeAvaliar: boolean;
  jaAvaliou: boolean;
  motivo: string;
  pedidoElegivelId?: number | null;
  avaliacaoExistente?: AvaliacaoResponseDTO | null;
}

export interface AvaliacaoFiltroParams {
  nota?: number | null;
  comFotos?: boolean;
  ordenarPor?: AvaliacaoOrdenacao;
  page?: number;
  size?: number;
}

export interface AvaliacaoCriarPayload {
  jogoId: number;
  nota: number;
  titulo?: string | null;
  comentario?: string | null;
  imagens?: File[];
}

export interface AvaliacaoAtualizarPayload {
  nota: number;
  titulo?: string | null;
  comentario?: string | null;
  removerImagemIds?: number[];
  novasImagens?: File[];
}
