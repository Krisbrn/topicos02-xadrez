import { formatTabuleiroLabel } from './tabuleiro.utils';

describe('formatTabuleiroLabel', () => {
  it('deve exibir nome temático com especificações entre parênteses', () => {
    expect(
      formatTabuleiroLabel({
        nomeTematico: 'Asgard',
        tamanho: '8x8 temático',
        material: { nome: 'mármore' }
      })
    ).toBe('Asgard (8x8 temático, mármore)');
  });

  it('deve omitir parênteses quando houver nome temático mas não houver especificações', () => {
    expect(
      formatTabuleiroLabel({
        nomeTematico: 'Arena Multiverso',
        tamanho: '',
        material: null
      })
    ).toBe('Arena Multiverso');
  });

  it('deve exibir apenas especificações sem parênteses quando não houver nome temático', () => {
    expect(
      formatTabuleiroLabel({
        nomeTematico: null,
        tamanho: '8x8 mármore travertino',
        material: { nome: 'fibra de carbono' }
      })
    ).toBe('8x8 mármore travertino, fibra de carbono');

    expect(
      formatTabuleiroLabel({
        nomeTematico: '   ',
        tamanho: '8x8 oficial',
        material: null
      })
    ).toBe('8x8 oficial');
  });

  it('deve retornar fallback legível quando não houver nome nem especificações', () => {
    expect(formatTabuleiroLabel({ nomeTematico: '', tamanho: '', material: null })).toBe(
      'Tabuleiro sem especificação'
    );
    expect(formatTabuleiroLabel(null)).toBe('Tabuleiro sem especificação');
  });
});
