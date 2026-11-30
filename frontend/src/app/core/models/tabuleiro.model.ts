import { FabricanteResponseDTO } from './fabricante.model';
import { MaterialResponseDTO } from './material.model';
import { TemaResumoDTO } from './tema.model';

export interface TabuleiroRequestDTO {
  tamanho: string;
  materialId: number;
  fabricanteId: number;
  custoProducao: number;
  nomeTematico?: string | null;
  temaId?: number | null;
}

export interface TabuleiroResponseDTO {
  id: number;
  tamanho: string;
  nomeTematico?: string | null;
  custoProducao: number;
  material: MaterialResponseDTO;
  fabricante: FabricanteResponseDTO;
  tema?: TemaResumoDTO | null;
  imagemUrl?: string | null;
  acessivelFrontend?: boolean;
  dataCadastro: string;
}
