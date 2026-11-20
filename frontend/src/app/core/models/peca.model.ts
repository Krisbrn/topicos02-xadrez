import { MaterialResponseDTO } from './material.model';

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
}

export interface PecaResponseDTO {
  id: number;
  cor: string;
  tipo: string;
  material: MaterialResponseDTO;
  diametroCm: number;
  alturaCm: number;
  imagemUrl?: string | null;
  dataCadastro: string;
}

