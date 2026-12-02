import { formatKitPecaLabel } from './kit-peca.utils';

describe('formatKitPecaLabel', () => {
  it('deve exibir nome e fabricante entre parênteses quando ambos existirem', () => {
    expect(
      formatKitPecaLabel({
        nome: 'Confronto Marvel vs Batfamília',
        fabricante: { nome: 'Chess Master' }
      })
    ).toBe('Confronto Marvel vs Batfamília (Chess Master)');
  });

  it('deve exibir apenas o nome quando não houver fabricante', () => {
    expect(formatKitPecaLabel({ nome: 'Kit Staunton Luxo', fabricante: null })).toBe(
      'Kit Staunton Luxo'
    );
  });

  it('deve exibir apenas o fabricante sem parênteses quando o kit não tiver nome', () => {
    expect(
      formatKitPecaLabel({
        nome: '   ',
        fabricante: { nome: 'Grande Mestre Oficina' }
      })
    ).toBe('Grande Mestre Oficina');

    expect(
      formatKitPecaLabel({
        nome: null,
        fabricante: { nome: 'Grande Mestre Oficina' }
      })
    ).toBe('Grande Mestre Oficina');
  });

  it('deve usar fallback amigável quando não houver nome nem fabricante', () => {
    expect(formatKitPecaLabel({ nome: '', fabricante: null })).toBe('Kit sem nome');
    expect(formatKitPecaLabel(null)).toBe('Kit sem nome');
  });
});
