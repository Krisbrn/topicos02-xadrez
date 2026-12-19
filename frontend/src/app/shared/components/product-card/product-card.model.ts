import { JogoXadrezClienteDTO } from '../../../core/models/catalogo-cliente.model';
import { JogoDesejoDTO } from '../../../core/models/lista-desejos.model';

export interface ProductCardBadge {
  label: string;
  tone: 'theme' | 'default' | 'muted';
  accentColor?: string | null;
}

export interface ProductCardItem {
  id: number;
  nome: string;
  preco: number;
  descricao?: string | null;
  imagemUrl?: string | null;
  estoqueDisponivel?: number;
  mediaAvaliacoes?: number;
  totalAvaliacoes?: number;
  fabricante?: string | null;
  badges?: ProductCardBadge[];
}

export interface MapJogoCardOptions {
  showThemeBadge?: boolean;
  themeOverride?: { nome: string; corDestaque?: string | null } | null;
  showBoardBadge?: boolean;
  showClockBadge?: boolean;
  showBrand?: boolean;
}

const BRL_FORMATTER = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL'
});

export function formatProductPrice(value: number): string {
  return BRL_FORMATTER.format(value ?? 0);
}

export function isProductOutOfStock(item: Pick<ProductCardItem, 'estoqueDisponivel'>): boolean {
  return item.estoqueDisponivel !== undefined && item.estoqueDisponivel <= 0;
}

export function getJogoFabricantePrincipal(jogo: JogoXadrezClienteDTO): string {
  return (
    jogo.tabuleiro?.fabricante?.nome ||
    jogo.kitPeca?.fabricante?.nome ||
    'Gambito Store'
  );
}

export function getJogoRelogioLabel(jogo: JogoXadrezClienteDTO): string {
  if (!jogo.relogio) {
    return 'Sem relógio';
  }
  if (jogo.relogio.relogioDigital) {
    return 'Relógio Digital';
  }
  if (jogo.relogio.relogioAnalogico) {
    return 'Relógio Analógico';
  }
  return 'Com Relógio';
}

function capitalizeTitle(value: string): string {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function mapJogoToProductCard(
  jogo: JogoXadrezClienteDTO,
  options: MapJogoCardOptions = {}
): ProductCardItem {
  const {
    showThemeBadge = true,
    themeOverride = null,
    showBoardBadge = true,
    showClockBadge = true,
    showBrand = true
  } = options;

  const badges: ProductCardBadge[] = [];
  const theme = themeOverride ?? jogo.tema ?? null;

  if (showThemeBadge && theme?.nome) {
    badges.push({
      label: theme.nome,
      tone: 'theme',
      accentColor: theme.corDestaque || '#18181b'
    });
  }

  if (showBoardBadge) {
    if (jogo.tabuleiro?.nomeTematico) {
      badges.push({ label: jogo.tabuleiro.nomeTematico, tone: 'default' });
    } else if (jogo.tabuleiro?.material?.nome) {
      badges.push({ label: capitalizeTitle(jogo.tabuleiro.material.nome), tone: 'default' });
    }
  }

  if (showClockBadge) {
    badges.push({ label: getJogoRelogioLabel(jogo), tone: 'muted' });
  }

  return {
    id: jogo.id,
    nome: jogo.nome,
    preco: jogo.preco,
    descricao: jogo.descricao,
    imagemUrl: jogo.imagemUrl ?? null,
    estoqueDisponivel: jogo.estoqueDisponivel,
    mediaAvaliacoes: jogo.mediaAvaliacoes,
    totalAvaliacoes: jogo.totalAvaliacoes,
    fabricante: showBrand ? getJogoFabricantePrincipal(jogo) : null,
    badges
  };
}

export function mapDesejoToProductCard(jogo: JogoDesejoDTO): ProductCardItem {
  return {
    id: jogo.id,
    nome: jogo.nome,
    preco: jogo.preco,
    imagemUrl: jogo.imagemUrl ?? null,
    mediaAvaliacoes: jogo.mediaAvaliacoes,
    totalAvaliacoes: jogo.totalAvaliacoes,
    badges: []
  };
}
