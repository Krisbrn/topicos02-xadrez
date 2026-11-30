import { MaterialResponseDTO } from './material.model';
import { TemaResumoDTO } from './tema.model';

export interface EnumItem {
  id: number;
  nome: string;
}

export interface PecaRequestDTO {
  corId: number;
  tipoId: number;
  materialId: number;
  diametroCm: number;
  alturaCm: number;
  personagem?: string | null;
  temaId?: number | null;
}

export interface PecaResponseDTO {
  id: number;
  cor: string;
  tipo: string;
  material: MaterialResponseDTO;
  diametroCm: number;
  alturaCm: number;
  personagem?: string | null;
  tema?: TemaResumoDTO | null;
  imagemUrl?: string | null;
  acessivelFrontend?: boolean;
  dataCadastro: string;
}
