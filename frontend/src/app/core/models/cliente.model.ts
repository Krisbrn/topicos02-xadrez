export interface Endereco {
  id?: number;
  rua: string;
  numero: string;
  complemento?: string;
  cep: string;
  cidade: string;
  estado: string;
  bairro: string;
  dataCadastro?: string;
}

export interface Cliente {
  id?: number;
  nome: string;
  cpf: string;
  email: string;
  telefone: string;
  endereco: Endereco;
  dataCadastro?: string;
}
