export interface CarrinhoItemDTO {
  jogoId: number;
  nome: string;
  descricao: string;
  imagemUrl?: string | null;
  temaNome?: string | null;
  temaSlug?: string | null;
  temaCorDestaque?: string | null;
  precoUnitario: number;
  quantidade: number;
  subtotal: number;
  estoqueDisponivel: number;
  disponivel: boolean;
  estoqueInsuficiente: boolean;
  adicionadoEm?: string | null;
}

export interface CarrinhoResponseDTO {
  itens: CarrinhoItemDTO[];
  totalItensDistintos: number;
  totalQuantidade: number;
  subtotal: number;
  temIndisponiveis: boolean;
  expiraEmSegundos?: number | null;
}

export interface CarrinhoItemRequestDTO {
  jogoId: number;
  quantidade: number;
}

export interface CarrinhoItemUpdateDTO {
  quantidade: number;
}
