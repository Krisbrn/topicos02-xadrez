import { FabricanteResponseDTO } from './fabricante.model';
import { PecaResponseDTO } from './peca.model';
import { TemaResumoDTO } from './tema.model';

export interface ItemKitRequestDTO {
  pecaId: number;
  quantidade: number;
}

export interface ItemKitResponseDTO {
  id: number;
  peca: PecaResponseDTO;
  quantidade: number;
}

export interface KitPecaRequestDTO {
  itens: ItemKitRequestDTO[];
  fabricanteId: number;
  custoProducao: number;
  nome?: string | null;
  temaId?: number | null;
}

export interface KitPecaResponseDTO {
  id: number;
  nome?: string | null;
  itens: ItemKitResponseDTO[];
  custoProducao: number;
  fabricante: FabricanteResponseDTO;
  tema?: TemaResumoDTO | null;
  imagemUrl?: string | null;
  acessivelFrontend?: boolean;
  dataCadastro: string;
}
