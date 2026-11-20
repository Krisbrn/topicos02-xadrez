import { FabricanteResponseDTO } from './fabricante.model';
import { PecaResponseDTO } from './peca.model';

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
}

export interface KitPecaResponseDTO {
  id: number;
  itens: ItemKitResponseDTO[];
  custoProducao: number;
  fabricante: FabricanteResponseDTO;
  imagemUrl?: string | null;
  dataCadastro: string;
}
