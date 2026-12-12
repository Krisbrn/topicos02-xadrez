import { describe, expect, it } from 'vitest';
import {
  MAX_IMAGE_SIZE_BYTES,
  formatFileSize,
  resolveImageUrl,
  validateImageFile
} from './image-url.utils';

describe('image-url.utils', () => {
  describe('resolveImageUrl', () => {
    it('deve retornar null quando imagemUrl for nula ou vazia', () => {
      expect(resolveImageUrl(null)).toBeNull();
      expect(resolveImageUrl(undefined)).toBeNull();
      expect(resolveImageUrl('   ')).toBeNull();
    });

    it('deve prefixar rotas relativas com /api', () => {
      expect(resolveImageUrl('/cliente/jogo-xadrez/1/imagem')).toBe('/api/cliente/jogo-xadrez/1/imagem');
      expect(resolveImageUrl('cliente/tabuleiro/2/imagem')).toBe('/api/cliente/tabuleiro/2/imagem');
    });

    it('deve anexar cacheBuster quando informado sem duplicar parâmetro v', () => {
      expect(resolveImageUrl('/cliente/jogo-xadrez/1/imagem', 12345)).toBe(
        '/api/cliente/jogo-xadrez/1/imagem?v=12345'
      );
      expect(resolveImageUrl('/cliente/jogo-xadrez/1/imagem?v=9f86d081884c', 12345)).toBe(
        '/api/cliente/jogo-xadrez/1/imagem?v=9f86d081884c&cb=12345'
      );
    });

    it('deve preservar URLs absolutas e blob/data sem prefixo', () => {
      expect(resolveImageUrl('https://cdn.example.com/foto.png')).toBe('https://cdn.example.com/foto.png');
      expect(resolveImageUrl('blob:http://localhost:4200/abc', 999)).toBe('blob:http://localhost:4200/abc');
    });
  });

  describe('validateImageFile', () => {
    it('deve aceitar JPEG, PNG e WEBP dentro do limite de 5 MB', () => {
      const png = new File([new Uint8Array([1, 2, 3])], 'foto.png', { type: 'image/png' });
      const jpg = new File([new Uint8Array([1, 2, 3])], 'foto.jpg', { type: 'image/jpeg' });
      const webp = new File([new Uint8Array([1, 2, 3])], 'foto.webp', { type: 'image/webp' });

      expect(validateImageFile(png)).toBeNull();
      expect(validateImageFile(jpg)).toBeNull();
      expect(validateImageFile(webp)).toBeNull();
    });

    it('deve rejeitar arquivo vazio', () => {
      const empty = new File([], 'vazio.png', { type: 'image/png' });
      expect(validateImageFile(empty)).toContain('vazio');
    });

    it('deve rejeitar formato não suportado', () => {
      const pdf = new File([new Uint8Array([1, 2, 3])], 'manual.pdf', { type: 'application/pdf' });
      expect(validateImageFile(pdf)).toContain('Formato não suportado');
    });

    it('deve rejeitar arquivo acima de 5 MB', () => {
      const large = new File([new Uint8Array(MAX_IMAGE_SIZE_BYTES + 1)], 'grande.png', {
        type: 'image/png'
      });
      expect(validateImageFile(large)).toContain('5 MB');
    });
  });

  describe('formatFileSize', () => {
    it('deve formatar bytes, KB e MB corretamente', () => {
      expect(formatFileSize(512)).toBe('512 B');
      expect(formatFileSize(2048)).toBe('2.0 KB');
      expect(formatFileSize(2 * 1024 * 1024)).toBe('2.00 MB');
    });
  });
});
