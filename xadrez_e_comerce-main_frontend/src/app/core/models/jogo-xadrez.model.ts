export interface JogoXadrez {
  id?: number;
  nome: string;
  preco: number;
  descricao: string;
  estoqueDisponivel: number;
  custoProducao: number;
  kitPecaId?: number | null;
  tabuleiroId?: number | null;
  relogioId?: number | null;
  dataCadastro?: string | Date;
}

