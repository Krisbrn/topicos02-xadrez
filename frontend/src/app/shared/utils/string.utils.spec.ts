import { describe, it, expect } from 'vitest';
import { normalizeText } from './string.utils';

describe('normalizeText', () => {
  it('deve converter letras maiúsculas em minúsculas', () => {
    expect(normalizeText('XADREZ')).toBe('xadrez');
    expect(normalizeText('Staunton')).toBe('staunton');
  });

  it('deve remover todos os tipos de acentos e diacríticos', () => {
    expect(normalizeText('Clássico')).toBe('classico');
    expect(normalizeText('Edição Especial')).toBe('edicao especial');
    expect(normalizeText('Peça de Xadrez')).toBe('peca de xadrez');
    expect(normalizeText('Mármore, Ébano e Marfim')).toBe('marmore, ebano e marfim');
    expect(normalizeText('Básico e Portátil')).toBe('basico e portatil');
    expect(normalizeText('À Á Â Ã Ä Å Ç È É Ê Ë Ì Í Î Ï Ñ Ò Ó Ô Õ Ö Ù Ú Û Ü Ý')).toBe(
      'a a a a a a c e e e e i i i i n o o o o o u u u u y'
    );
  });

  it('deve remover diacríticos isolados comuns de digitação em teclado', () => {
    expect(normalizeText('´')).toBe('');
    expect(normalizeText('`')).toBe('');
    expect(normalizeText('^')).toBe('');
    expect(normalizeText('~')).toBe('');
    expect(normalizeText('jogo´')).toBe('jogo');
  });

  it('deve tratar valores nulos e indefinidos retornando string vazia', () => {
    expect(normalizeText(null)).toBe('');
    expect(normalizeText(undefined)).toBe('');
  });

  it('deve converter números para string normalizada', () => {
    expect(normalizeText(12345)).toBe('12345');
    expect(normalizeText(0)).toBe('0');
  });
});
