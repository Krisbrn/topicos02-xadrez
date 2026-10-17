import { describe, it, expect } from 'vitest';
import { createNormalizedFilterPredicate } from './table-filter.utils';

interface JogoExemplo {
  id: number;
  nome: string;
  descricao: string;
  preco: number;
}

describe('createNormalizedFilterPredicate', () => {
  const jogos: JogoExemplo[] = [
    {
      id: 1,
      nome: 'Xadrez Clássico Staunton',
      descricao: 'Peças em madeira maciça com peso duplo e acabamento artesanal',
      preco: 250.0
    },
    {
      id: 2,
      nome: 'Edição de Luxo Torneio Oficial',
      descricao: 'Ideal para competições, acabamento em mármore e feltro verde',
      preco: 450.0
    },
    {
      id: 3,
      nome: 'Xadrez Escolar Magnético',
      descricao: 'Prático e portátil para iniciantes e crianças',
      preco: 89.9
    }
  ];

  const predicate = createNormalizedFilterPredicate<JogoExemplo>(['nome', 'descricao', 'id']);

  it('deve encontrar correspondências ignorando acentos no termo pesquisado', () => {
    // Busca sem acento, quando o dado possui acento ("Clássico")
    const filtradosSemAcento = jogos.filter((j) => predicate(j, 'classico'));
    expect(filtradosSemAcento).toHaveLength(1);
    expect(filtradosSemAcento[0].id).toBe(1);

    // Busca com acento, quando o dado possui acento ("Edição")
    const filtradosComAcento = jogos.filter((j) => predicate(j, 'edição'));
    expect(filtradosComAcento).toHaveLength(1);
    expect(filtradosComAcento[0].id).toBe(2);

    // Busca com acento inexistente no dado ("mágnetico" vs "magnético")
    const filtradosAcentosVariados = jogos.filter((j) => predicate(j, 'portatil'));
    expect(filtradosAcentosVariados).toHaveLength(1);
    expect(filtradosAcentosVariados[0].id).toBe(3);
  });

  it('deve encontrar correspondências ignorando maiúsculas e minúsculas', () => {
    const filtradosMaiusculo = jogos.filter((j) => predicate(j, 'STAUNTON'));
    expect(filtradosMaiusculo).toHaveLength(1);
    expect(filtradosMaiusculo[0].nome).toBe('Xadrez Clássico Staunton');

    const filtradosMinusculo = jogos.filter((j) => predicate(j, 'torneio oficial'));
    expect(filtradosMinusculo).toHaveLength(1);
    expect(filtradosMinusculo[0].id).toBe(2);
  });

  it('deve suportar busca com múltiplos termos em campos diferentes', () => {
    // "staunton" está no nome, "madeira" está na descrição
    const filtradosMultiplosTermos = jogos.filter((j) => predicate(j, 'staunton madeira'));
    expect(filtradosMultiplosTermos).toHaveLength(1);
    expect(filtradosMultiplosTermos[0].id).toBe(1);

    // Ordem inversa: "madeira staunton"
    const filtradosOrdemInversa = jogos.filter((j) => predicate(j, 'madeira staunton'));
    expect(filtradosOrdemInversa).toHaveLength(1);
    expect(filtradosOrdemInversa[0].id).toBe(1);
  });

  it('deve retornar todos os registros quando o filtro estiver vazio ou apenas com espaços', () => {
    expect(jogos.filter((j) => predicate(j, ''))).toHaveLength(3);
    expect(jogos.filter((j) => predicate(j, '   '))).toHaveLength(3);
  });

  it('deve retornar vazio quando nenhum registro corresponder', () => {
    expect(jogos.filter((j) => predicate(j, 'dama e gamão'))).toHaveLength(0);
  });

  it('deve pesquisar em todas as propriedades quando nenhum campo for especificado', () => {
    const predicateGenerico = createNormalizedFilterPredicate<JogoExemplo>();
    const filtradosPorPreco = jogos.filter((j) => predicateGenerico(j, '250'));
    expect(filtradosPorPreco).toHaveLength(1);
    expect(filtradosPorPreco[0].id).toBe(1);
  });
});
