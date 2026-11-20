import { FabricanteResponseDTO } from './fabricante.model';
import { EnumItem } from './peca.model';

export type TipoRelogio = 'DIGITAL' | 'ANALOGICO';

export interface RelogioDigitalRequestDTO {
  tipo: 'DIGITAL';
  modelo: string;
  dimensoes: string;
  fabricanteId: number;
  custoProducao: number;
  incremento: number;
  displayDuplo: boolean;
  temBuzzer: boolean;
  modoTempo: string[];
}

export interface RelogioAnalogicoRequestDTO {
  tipo: 'ANALOGICO';
  modelo: string;
  dimensoes: string;
  fabricanteId: number;
  custoProducao: number;
  temBandeira: boolean;
  necessitaPilha: boolean;
  mecanismo: number;
}

export type RelogioRequestDTO = RelogioDigitalRequestDTO | RelogioAnalogicoRequestDTO;

export interface RelogioDigitalResponseDTO {
  incremento: number;
  displayDuplo: boolean;
  temBuzzer: boolean;
  modoTempo: string[];
}

export interface RelogioAnalogicoResponseDTO {
  temBandeira: boolean;
  necessitaPilha: boolean;
  mecanismo: EnumItem;
}

export interface RelogioResponseDTO {
  id: number;
  modelo: string;
  dimensoes: string;
  custoProducao: number;
  fabricante: FabricanteResponseDTO;
  relogioDigital?: RelogioDigitalResponseDTO | null;
  relogioAnalogico?: RelogioAnalogicoResponseDTO | null;
  imagemUrl?: string | null;
  dataCadastro: string;
}

