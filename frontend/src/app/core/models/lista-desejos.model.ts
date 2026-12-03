export interface JogoDesejoDTO {
  id: number;
  nome: string;
  preco: number;
  imagemUrl?: string | null;
}

export interface ListaDesejosResponseDTO {
  id: number | null;
  usuarioId?: number | null;
  usuarioEmail?: string | null;
  jogos: JogoDesejoDTO[];
  dataCadastro?: string | null;
}
