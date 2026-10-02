export interface ItemKitRequest {
  pecaId: number;
  quantidade: number;
}

export interface PecaResponse {
  id: number;
  cor?: string;
  tipo?: string;
  material?: { id: number; nome: string };
  diametroCm?: number;
  alturaCm?: number;
}

export interface ItemKitResponse {
  id?: number;
  peca?: PecaResponse;
  quantidade: number;
}

export interface FabricanteResponse {
  id: number;
  nome: string;
  cnpj?: string;
  telefone?: string;
}

// DTO de Envio (Request) exatamente como esperado pelo Quarkus
export interface KitPecaRequest {
  itens: ItemKitRequest[];
  fabricanteId: number;
  custoProducao: number;
}

// DTO de Resposta (Response) retornado pelo Quarkus
export interface KitPecaResponse {
  id: number;
  itens: ItemKitResponse[];
  custoProducao: number;
  fabricante?: FabricanteResponse;
  dataCadastro?: string | Date;
}

// Interface unificada para tipagem no front-end
export interface KitPeca {
  id?: number;
  nome?: string;
  itens: ItemKitRequest[] | ItemKitResponse[];
  fabricanteId?: number;
  fabricante?: FabricanteResponse;
  custoProducao: number;
  dataCadastro?: string | Date;
}
