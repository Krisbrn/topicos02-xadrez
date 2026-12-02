export interface KitPecaLabelSource {
  nome?: string | null;
  fabricante?: { nome?: string | null } | null;
}

/**
 * Formata o rótulo legível de um Kit de Peças sem expor o ID técnico (`Kit #<id>`).
 * - Com nome e fabricante: `Nome do Kit (Fabricante)`
 * - Com nome e sem fabricante: `Nome do Kit`
 * - Sem nome e com fabricante: `Fabricante`
 * - Sem nome e sem fabricante: `Kit sem nome`
 */
export function formatKitPecaLabel(kit?: KitPecaLabelSource | null): string {
  const nome = kit?.nome?.trim();
  const fabricante = kit?.fabricante?.nome?.trim();

  if (nome && fabricante) {
    return `${nome} (${fabricante})`;
  }
  if (nome) {
    return nome;
  }
  if (fabricante) {
    return fabricante;
  }
  return 'Kit sem nome';
}
