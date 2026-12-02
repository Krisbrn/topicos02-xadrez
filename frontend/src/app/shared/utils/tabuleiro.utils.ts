export interface TabuleiroLabelSource {
  nomeTematico?: string | null;
  tamanho?: string | null;
  material?: { nome?: string | null } | null;
}

/**
 * Formata o rótulo legível de um Tabuleiro sem expor o ID técnico (`Tabuleiro #<id>`).
 * - Com nome e especificações: `Nome (tamanho, material)`
 * - Com nome e sem especificações: `Nome`
 * - Sem nome e com especificações: `tamanho, material` (sem parênteses externos)
 * - Sem nome e sem especificações: `Tabuleiro sem especificação`
 */
export function formatTabuleiroLabel(tab?: TabuleiroLabelSource | null): string {
  const nome = tab?.nomeTematico?.trim();
  const specs = [tab?.tamanho?.trim(), tab?.material?.nome?.trim()]
    .filter((part): part is string => Boolean(part))
    .join(', ');

  if (nome && specs) {
    return `${nome} (${specs})`;
  }
  if (nome) {
    return nome;
  }
  if (specs) {
    return specs;
  }
  return 'Tabuleiro sem especificação';
}
