import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatRadioModule } from '@angular/material/radio';
import { MatDividerModule } from '@angular/material/divider';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatMenuModule } from '@angular/material/menu';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { catchError, finalize, forkJoin, of } from 'rxjs';

import { JogoXadrezClienteDTO } from '../../core/models/catalogo-cliente.model';
import { TemaClienteDTO } from '../../core/models/tema.model';
import { CatalogoClienteService } from '../../core/services/catalogo-cliente.service';
import { AuthService } from '../../core/services/auth.service';
import { CarrinhoService } from '../../core/services/carrinho.service';
import { LoadingService } from '../../core/services/loading.service';
import { normalizeText } from '../../shared/utils/string.utils';
import { ProductImagePlaceholderComponent } from '../../shared/components/product-image-placeholder/product-image-placeholder.component';
import { CartButtonComponent } from '../../shared/components/cart-button/cart-button.component';
import { WishlistButtonComponent } from '../../shared/components/wishlist-button/wishlist-button.component';
import { StarRatingComponent } from '../../shared/components/star-rating/star-rating.component';
import { JogoDetalheDialogComponent } from '../home/jogo-detalhe-dialog/jogo-detalhe-dialog.component';

export type RelogioFilter = 'TODOS' | 'DIGITAL' | 'ANALOGICO' | 'SEM_RELOGIO';
export type FaixaPrecoFilter = 'TODAS' | 'ATE_500' | '500_A_800' | 'ACIMA_800';
export type SortOption = 'DESTAQUE' | 'MENOR_PRECO' | 'MAIOR_PRECO' | 'NOME_ASC';

@Component({
  selector: 'app-pesquisa',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatChipsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatRadioModule,
    MatDividerModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatMenuModule,
    MatDialogModule,
    ProductImagePlaceholderComponent,
    CartButtonComponent,
    WishlistButtonComponent,
    StarRatingComponent
  ],
  templateUrl: './pesquisa.component.html',
  styleUrls: ['./pesquisa.component.css']
})
export class PesquisaComponent implements OnInit {
  private readonly catalogoService = inject(CatalogoClienteService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  readonly authService = inject(AuthService);
  readonly carrinhoService = inject(CarrinhoService);
  readonly loadingService = inject(LoadingService);

  private readonly priceFormatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });

  readonly jogos = signal<JogoXadrezClienteDTO[]>([]);
  readonly temas = signal<TemaClienteDTO[]>([]);
  readonly carregando = signal<boolean>(true);
  readonly erroCarregamento = signal<string | null>(null);

  readonly searchTerm = signal<string>('');
  readonly selectedTema = signal<string>('TODOS');
  readonly selectedRelogio = signal<RelogioFilter>('TODOS');
  readonly selectedFaixa = signal<FaixaPrecoFilter>('TODAS');
  readonly selectedMaterial = signal<string>('TODOS');
  readonly selectedFabricante = signal<string>('TODOS');
  readonly sortBy = signal<SortOption>('DESTAQUE');

  readonly mobileFiltersOpen = signal<boolean>(false);
  readonly pageIndex = signal<number>(0);
  readonly pageSize = signal<number>(12);

  readonly materiaisDisponiveis = computed(() => {
    const set = new Set<string>();
    for (const jogo of this.jogos()) {
      const mat = jogo.tabuleiro?.material?.nome?.trim();
      if (mat) {
        set.add(mat);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  });

  readonly fabricantesDisponiveis = computed(() => {
    const set = new Set<string>();
    for (const jogo of this.jogos()) {
      const fabTab = jogo.tabuleiro?.fabricante?.nome?.trim();
      const fabKit = jogo.kitPeca?.fabricante?.nome?.trim();
      if (fabTab) {
        set.add(fabTab);
      }
      if (fabKit) {
        set.add(fabKit);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  });

  readonly activeFiltersCount = computed(() => {
    let count = 0;
    if (this.searchTerm().trim()) count++;
    if (this.selectedTema() !== 'TODOS') count++;
    if (this.selectedRelogio() !== 'TODOS') count++;
    if (this.selectedFaixa() !== 'TODAS') count++;
    if (this.selectedMaterial() !== 'TODOS') count++;
    if (this.selectedFabricante() !== 'TODOS') count++;
    return count;
  });

  readonly activeChips = computed(() => {
    const chips: { key: string; label: string }[] = [];
    const q = this.searchTerm().trim();
    if (q) {
      chips.push({ key: 'q', label: `Busca: "${q}"` });
    }
    if (this.selectedTema() !== 'TODOS') {
      const temaNome =
        this.temas().find((t) => t.slug === this.selectedTema())?.nome || this.selectedTema();
      chips.push({ key: 'tema', label: `Tema: ${temaNome}` });
    }
    if (this.selectedRelogio() !== 'TODOS') {
      const mapRel: Record<RelogioFilter, string> = {
        TODOS: '',
        DIGITAL: 'Relógio Digital',
        ANALOGICO: 'Relógio Analógico',
        SEM_RELOGIO: 'Sem Relógio'
      };
      chips.push({ key: 'relogio', label: mapRel[this.selectedRelogio()] });
    }
    if (this.selectedFaixa() !== 'TODAS') {
      const mapFaixa: Record<FaixaPrecoFilter, string> = {
        TODAS: '',
        ATE_500: 'Até R$ 500',
        '500_A_800': 'R$ 500 a R$ 800',
        ACIMA_800: 'Acima de R$ 800'
      };
      chips.push({ key: 'faixa', label: `Preço: ${mapFaixa[this.selectedFaixa()]}` });
    }
    if (this.selectedMaterial() !== 'TODOS') {
      chips.push({ key: 'material', label: `Material: ${this.selectedMaterial()}` });
    }
    if (this.selectedFabricante() !== 'TODOS') {
      chips.push({ key: 'fabricante', label: `Fabricante: ${this.selectedFabricante()}` });
    }
    return chips;
  });

  readonly jogosFiltrados = computed(() => {
    const termos = normalizeText(this.searchTerm())
      .split(/\s+/)
      .filter((t) => t.length > 0);
    const temaSlug = this.selectedTema();
    const relogio = this.selectedRelogio();
    const faixa = this.selectedFaixa();
    const material = this.selectedMaterial();
    const fabricante = this.selectedFabricante();
    const ordenacao = this.sortBy();

    const filtrados = this.jogos().filter((jogo) => {
      if (temaSlug !== 'TODOS' && jogo.tema?.slug !== temaSlug) {
        return false;
      }

      if (relogio === 'DIGITAL' && !jogo.relogio?.relogioDigital) {
        return false;
      }
      if (relogio === 'ANALOGICO' && !jogo.relogio?.relogioAnalogico) {
        return false;
      }
      if (relogio === 'SEM_RELOGIO' && jogo.relogio) {
        return false;
      }

      if (faixa === 'ATE_500' && jogo.preco > 500) {
        return false;
      }
      if (faixa === '500_A_800' && (jogo.preco < 500 || jogo.preco > 800)) {
        return false;
      }
      if (faixa === 'ACIMA_800' && jogo.preco <= 800) {
        return false;
      }

      if (material !== 'TODOS') {
        const matJogo = jogo.tabuleiro?.material?.nome?.trim() ?? '';
        if (matJogo !== material) {
          return false;
        }
      }

      if (fabricante !== 'TODOS') {
        const fabTab = jogo.tabuleiro?.fabricante?.nome?.trim() ?? '';
        const fabKit = jogo.kitPeca?.fabricante?.nome?.trim() ?? '';
        if (fabTab !== fabricante && fabKit !== fabricante) {
          return false;
        }
      }

      if (termos.length > 0) {
        const personagens = (jogo.kitPeca?.itens ?? [])
          .map((item) => item.peca.personagem)
          .filter(Boolean)
          .join(' ');

        const corpus = normalizeText(
          [
            jogo.nome,
            jogo.descricao,
            jogo.tema?.nome,
            jogo.tabuleiro?.nomeTematico,
            jogo.tabuleiro?.tamanho,
            jogo.tabuleiro?.material?.nome,
            jogo.tabuleiro?.fabricante?.nome,
            jogo.kitPeca?.nome,
            jogo.kitPeca?.fabricante?.nome,
            personagens,
            jogo.relogio?.modelo,
            jogo.relogio?.relogioDigital ? 'digital' : '',
            jogo.relogio?.relogioAnalogico ? 'analogico' : ''
          ].join(' ')
        );
        return termos.every((t) => corpus.includes(t));
      }

      return true;
    });

    const copia = [...filtrados];
    switch (ordenacao) {
      case 'MENOR_PRECO':
        return copia.sort((a, b) => a.preco - b.preco);
      case 'MAIOR_PRECO':
        return copia.sort((a, b) => b.preco - a.preco);
      case 'NOME_ASC':
        return copia.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      default:
        return copia;
    }
  });

  readonly jogosPaginados = computed(() => {
    const start = this.pageIndex() * this.pageSize();
    return this.jogosFiltrados().slice(start, start + this.pageSize());
  });

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      this.searchTerm.set(params.get('q') ?? '');
      this.selectedTema.set(params.get('tema') ?? 'TODOS');
      this.selectedRelogio.set((params.get('relogio') as RelogioFilter) || 'TODOS');
      this.selectedFaixa.set((params.get('faixa') as FaixaPrecoFilter) || 'TODAS');
      this.selectedMaterial.set(params.get('material') ?? 'TODOS');
      this.selectedFabricante.set(params.get('fabricante') ?? 'TODOS');
      this.sortBy.set((params.get('ordem') as SortOption) || 'DESTAQUE');
      this.pageIndex.set(0);
    });

    this.carregarDados();
  }

  carregarDados(): void {
    this.carregando.set(true);
    this.erroCarregamento.set(null);

    forkJoin({
      jogos: this.catalogoService.findAllJogos(),
      temas: this.catalogoService.findAllTemas().pipe(catchError(() => of([])))
    })
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: ({ jogos, temas }) => {
          this.jogos.set(Array.isArray(jogos) ? jogos : []);
          this.temas.set(Array.isArray(temas) ? temas : []);
        },
        error: () => {
          this.erroCarregamento.set(
            'Não foi possível carregar os produtos no momento. Tente novamente.'
          );
        }
      });
  }

  atualizarBusca(valor: string): void {
    this.searchTerm.set(valor);
    this.pageIndex.set(0);
    this.sincronizarUrl();
  }

  selecionarTema(slug: string): void {
    this.selectedTema.set(slug);
    this.pageIndex.set(0);
    this.sincronizarUrl();
  }

  selecionarRelogio(valor: RelogioFilter): void {
    this.selectedRelogio.set(valor);
    this.pageIndex.set(0);
    this.sincronizarUrl();
  }

  selecionarFaixa(valor: FaixaPrecoFilter): void {
    this.selectedFaixa.set(valor);
    this.pageIndex.set(0);
    this.sincronizarUrl();
  }

  selecionarMaterial(valor: string): void {
    this.selectedMaterial.set(valor);
    this.pageIndex.set(0);
    this.sincronizarUrl();
  }

  selecionarFabricante(valor: string): void {
    this.selectedFabricante.set(valor);
    this.pageIndex.set(0);
    this.sincronizarUrl();
  }

  selecionarOrdenacao(valor: SortOption): void {
    this.sortBy.set(valor);
    this.pageIndex.set(0);
    this.sincronizarUrl();
  }

  removerChip(key: string): void {
    if (key === 'q') this.searchTerm.set('');
    if (key === 'tema') this.selectedTema.set('TODOS');
    if (key === 'relogio') this.selectedRelogio.set('TODOS');
    if (key === 'faixa') this.selectedFaixa.set('TODAS');
    if (key === 'material') this.selectedMaterial.set('TODOS');
    if (key === 'fabricante') this.selectedFabricante.set('TODOS');
    this.pageIndex.set(0);
    this.sincronizarUrl();
  }

  limparFiltros(): void {
    this.searchTerm.set('');
    this.selectedTema.set('TODOS');
    this.selectedRelogio.set('TODOS');
    this.selectedFaixa.set('TODAS');
    this.selectedMaterial.set('TODOS');
    this.selectedFabricante.set('TODOS');
    this.sortBy.set('DESTAQUE');
    this.pageIndex.set(0);
    this.sincronizarUrl();
  }

  aoPaginar(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
  }

  abrirDetalhes(jogo: JogoXadrezClienteDTO): void {
    this.dialog.open(JogoDetalheDialogComponent, {
      data: jogo,
      width: '780px',
      maxWidth: '95vw',
      maxHeight: '90vh',
      autoFocus: false
    });
  }

  logout(): void {
    this.authService.logout();
  }

  adicionarAoCarrinho(jogo: JogoXadrezClienteDTO): void {
    if (this.estaEsgotado(jogo) || this.authService.isAdmin()) {
      return;
    }
    this.carrinhoService.adicionarItem(jogo.id, 1).subscribe();
  }

  estaEsgotado(jogo: JogoXadrezClienteDTO): boolean {
    return jogo.estoqueDisponivel !== undefined && jogo.estoqueDisponivel <= 0;
  }

  formatPrice(value: number): string {
    return this.priceFormatter.format(value ?? 0);
  }

  getRelogioBadge(jogo: JogoXadrezClienteDTO): string {
    if (!jogo.relogio) return 'Sem relógio';
    if (jogo.relogio.relogioDigital) return 'Relógio Digital';
    if (jogo.relogio.relogioAnalogico) return 'Relógio Analógico';
    return 'Com Relógio';
  }

  getFabricantePrincipal(jogo: JogoXadrezClienteDTO): string {
    return (
      jogo.tabuleiro?.fabricante?.nome ||
      jogo.kitPeca?.fabricante?.nome ||
      'Gambito Store'
    );
  }

  private sincronizarUrl(): void {
    const queryParams: Record<string, string | null> = {
      q: this.searchTerm().trim() || null,
      tema: this.selectedTema() !== 'TODOS' ? this.selectedTema() : null,
      relogio: this.selectedRelogio() !== 'TODOS' ? this.selectedRelogio() : null,
      faixa: this.selectedFaixa() !== 'TODAS' ? this.selectedFaixa() : null,
      material: this.selectedMaterial() !== 'TODOS' ? this.selectedMaterial() : null,
      fabricante: this.selectedFabricante() !== 'TODOS' ? this.selectedFabricante() : null,
      ordem: this.sortBy() !== 'DESTAQUE' ? this.sortBy() : null
    };

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      replaceUrl: true
    });
  }
}
