/**
 * Normaliza um texto removendo qualquer tipo de acentuação gráfica ou diacrítico
 * e convertendo todos os caracteres para letras minúsculas.
 *
 * Suporta com segurança:
 * - Acentos agudos, circunflexos, graves, tis, tremas e cedilhas (á, à, â, ã, ä, é, ê, í, ó, ô, õ, ú, ü, ç, etc.)
 * - Letras maiúsculas e minúsculas
 * - Diacríticos isolados (´, `, ^, ~, ¨, ¸)
 * - Valores numéricos, nulos ou indefinidos
 *
 * Exemplos:
 * - normalizeText('Clássico')   => 'classico'
 * - normalizeText('CLASSICO')   => 'classico'
 * - normalizeText('Edição')     => 'edicao'
 * - normalizeText('Peça')       => 'peca'
 * - normalizeText('Mármore')    => 'marmore'
 * - normalizeText('Básico')     => 'basico'
 *
 * @param value Valor a ser normalizado
 * @returns Texto normalizado em minúsculas e sem acentos
 */
export function normalizeText(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }

  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u00B4\u0060\u005E\u007E\u00A8\u00B8]/g, '')
    .toLowerCase();
}
