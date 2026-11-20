import { FabricanteResponseDTO } from './fabricante.model';
import { MaterialResponseDTO } from './material.model';

export interface TabuleiroRequestDTO {
  tamanho: string;
  materialId: number;
  fabricanteId: number;
  custoProducao: number;
}

export interface TabuleiroResponseDTO {
  id: number;
  tamanho: string;
  custoProducao: number;
  material: MaterialResponseDTO;
  fabricante: FabricanteResponseDTO;
  imagemUrl?: string | null;
  dataCadastro: string;
}

