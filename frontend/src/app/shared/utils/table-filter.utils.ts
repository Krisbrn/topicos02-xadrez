import { normalizeText } from './string.utils';

/**
 * Extrai recursivamente todo o conteúdo textual de um valor, objeto ou array,
 * normalizando cada trecho para busca sem acentos e minúsculo.
 */
function extractSearchableValues(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }

  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return normalizeText(value);
  }

  if (Array.isArray(value)) {
    return value.map((item) => extractSearchableValues(item)).join(' ');
  }

  if (typeof value === 'object') {
    return Object.values(value as Record<string, unknown>)
      .map((val) => extractSearchableValues(val))
      .join(' ');
  }

  return '';
}

/**
 * Cria um predicado de filtro (filterPredicate) para MatTableDataSource com:
 * 1. Remoção total de acentos e diacríticos (ex: 'á' e 'a', 'ç' e 'c', 'ã' e 'a' são idênticos).
 * 2. Case-insensitivity (ignora maiúsculas e minúsculas).
 * 3. Suporte a múltiplos termos de busca separados por espaço.
 * 4. Suporte a campos específicos ou a todas as propriedades do registro (incluindo objetos aninhados).
 *
 * @param searchableFields Campos específicos do objeto a serem considerados na busca.
 *                         Se não informado, pesquisa recursivamente em todas as propriedades.
 * @returns Função predicado para MatTableDataSource.filterPredicate.
 */
export function createNormalizedFilterPredicate<T>(
  searchableFields?: (keyof T)[]
): (data: T, filter: string) => boolean {
  return (data: T, filter: string): boolean => {
    if (!filter) {
      return true;
    }

    const normalizedFilter = normalizeText(filter).trim();
    if (!normalizedFilter) {
      return true;
    }

    // Divide em palavras-chave para busca refinada
    const searchTerms = normalizedFilter.split(/\s+/).filter((term) => term.length > 0);
    if (searchTerms.length === 0) {
      return true;
    }

    let targetText = '';
    if (searchableFields && searchableFields.length > 0) {
      targetText = searchableFields
        .map((field) => extractSearchableValues(data[field]))
        .join(' ');
    } else if (data && typeof data === 'object') {
      targetText = extractSearchableValues(data);
    }

    // Garante que cada palavra pesquisada esteja contida nos dados (sem acentos e minúsculo)
    return searchTerms.every((term) => targetText.includes(term));
  };
}
