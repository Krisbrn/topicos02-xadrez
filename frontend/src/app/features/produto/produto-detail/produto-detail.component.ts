import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatTabsModule } from '@angular/material/tabs';
import { MatDividerModule } from '@angular/material/divider';
import { MatListModule } from '@angular/material/list';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatMenuModule } from '@angular/material/menu';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { finalize } from 'rxjs';

import {
  ItemKitClienteDTO,
  JogoXadrezClienteDTO
} from '../../../core/models/catalogo-cliente.model';
import { AvaliacaoResumoDTO } from '../../../core/models/avaliacao.model';
import { CatalogoClienteService } from '../../../core/services/catalogo-cliente.service';
import { AuthService } from '../../../core/services/auth.service';
import { CarrinhoService } from '../../../core/services/carrinho.service';
import { LoadingService } from '../../../core/services/loading.service';
import { ProductImagePlaceholderComponent } from '../../../shared/components/product-image-placeholder/product-image-placeholder.component';
import { CartButtonComponent } from '../../../shared/components/cart-button/cart-button.component';
import { WishlistButtonComponent } from '../../../shared/components/wishlist-button/wishlist-button.component';
import { StarRatingComponent } from '../../../shared/components/star-rating/star-rating.component';
import {
  ImagePreviewDialogComponent,
  ImagePreviewDialogData
} from '../../../shared/components/image-preview-dialog/image-preview-dialog.component';
import { AvaliacoesSectionComponent } from '../../avaliacoes/components/avaliacoes-section/avaliacoes-section.component';

@Component({
  selector: 'app-produto-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatChipsModule,
    MatTabsModule,
    MatDividerModule,
    MatListModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatMenuModule,
    MatDialogModule,
    ProductImagePlaceholderComponent,
    CartButtonComponent,
    WishlistButtonComponent,
    StarRatingComponent,
    AvaliacoesSectionComponent
  ],
  templateUrl: './produto-detail.component.html',
  styleUrls: ['./produto-detail.component.css']
})
export class ProdutoDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly catalogoService = inject(CatalogoClienteService);
  private readonly dialog = inject(MatDialog);
  readonly authService = inject(AuthService);
  readonly carrinhoService = inject(CarrinhoService);
  readonly loadingService = inject(LoadingService);

  private pendenteScrollAvaliacoes = false;
  private scrollTimerId: ReturnType<typeof setTimeout> | null = null;

  private readonly priceFormatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });

  readonly jogo = signal<JogoXadrezClienteDTO | null>(null);
  readonly carregando = signal<boolean>(true);
  readonly erro = signal<string | null>(null);
  readonly quantidade = signal<number>(1);
  readonly mediaAtual = signal<number>(0);
  readonly totalAvaliacoesAtual = signal<number>(0);

  readonly estoqueDisponivel = computed(() => {
    const j = this.jogo();
    return j?.estoqueDisponivel !== undefined ? j.estoqueDisponivel : null;
  });

  readonly estaEsgotado = computed(() => {
    const est = this.estoqueDisponivel();
    return est !== null && est <= 0;
  });

  readonly totalPecas = computed(() => {
    const itens = this.jogo()?.kitPeca?.itens ?? [];
    return itens.reduce((acc, item) => acc + (item.quantidade || 0), 0);
  });

  readonly itensBrancos = computed<ItemKitClienteDTO[]>(() =>
    (this.jogo()?.kitPeca?.itens ?? []).filter((item) =>
      (item.peca.cor || '').toLowerCase().startsWith('branc')
    )
  );

  readonly itensPretos = computed<ItemKitClienteDTO[]>(() =>
    (this.jogo()?.kitPeca?.itens ?? []).filter((item) =>
      (item.peca.cor || '').toLowerCase().startsWith('pret')
    )
  );

  readonly outrosItens = computed<ItemKitClienteDTO[]>(() =>
    (this.jogo()?.kitPeca?.itens ?? []).filter((item) => {
      const cor = (item.peca.cor || '').toLowerCase();
      return !cor.startsWith('branc') && !cor.startsWith('pret');
    })
  );

  readonly tipoRelogioLabel = computed(() => {
    const rel = this.jogo()?.relogio;
    if (!rel) {
      return 'Sem relógio';
    }
    if (rel.relogioDigital) {
      return 'Relógio Digital';
    }
    if (rel.relogioAnalogico) {
      return 'Relógio Analógico';
    }
    return 'Relógio';
  });

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => {
      if (this.scrollTimerId !== null) {
        clearTimeout(this.scrollTimerId);
        this.scrollTimerId = null;
      }
    });

    this.route.fragment
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((fragment) => {
        if (fragment !== 'avaliacoes') {
          return;
        }
        if (!this.carregando() && this.jogo()) {
          this.agendarRolagemAvaliacoes();
        } else {
          this.pendenteScrollAvaliacoes = true;
        }
      });

    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const id = Number(params.get('id'));
        if (!id || Number.isNaN(id)) {
          this.erro.set('Produto inválido.');
          this.carregando.set(false);
          return;
        }
        this.carregarProduto(id);
      });
  }

  carregarProduto(id: number): void {
    this.carregando.set(true);
    this.erro.set(null);
    this.quantidade.set(1);

    this.catalogoService
      .findJogoById(id)
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: (dados) => {
          this.jogo.set(dados);
          this.mediaAtual.set(dados.mediaAvaliacoes ?? 0);
          this.totalAvaliacoesAtual.set(dados.totalAvaliacoes ?? 0);
          if (this.pendenteScrollAvaliacoes) {
            this.pendenteScrollAvaliacoes = false;
            this.agendarRolagemAvaliacoes();
          }
        },
        error: () => {
          this.erro.set('Produto não encontrado ou indisponível no momento.');
        }
      });
  }

  onResumoAtualizado(resumo: AvaliacaoResumoDTO): void {
    this.mediaAtual.set(resumo.mediaEstrelas);
    this.totalAvaliacoesAtual.set(resumo.totalAvaliacoes);
  }

  incrementarQuantidade(): void {
    const limite = this.estoqueDisponivel() ?? 99;
    if (this.quantidade() < limite) {
      this.quantidade.update((q) => q + 1);
    }
  }

  decrementarQuantidade(): void {
    if (this.quantidade() > 1) {
      this.quantidade.update((q) => q - 1);
    }
  }

  comprarAgora(): void {
    const j = this.jogo();
    if (!j || this.estaEsgotado() || this.authService.isAdmin()) {
      return;
    }
    this.carrinhoService.comprarAgora(j.id, this.quantidade()).subscribe();
  }

  adicionarAoCarrinho(): void {
    const j = this.jogo();
    if (!j || this.estaEsgotado() || this.authService.isAdmin()) {
      return;
    }
    this.carrinhoService.adicionarItem(j.id, this.quantidade()).subscribe();
  }

  abrirZoomImagem(): void {
    const j = this.jogo();
    if (!j?.imagemUrl) {
      return;
    }

    const data: ImagePreviewDialogData = {
      titulo: j.nome,
      subtitulo: this.formatPrice(j.preco),
      descricao: j.descricao,
      imagemUrl: j.imagemUrl
    };

    this.dialog.open(ImagePreviewDialogComponent, {
      data,
      width: '720px',
      maxWidth: '95vw'
    });
  }

  rolarParaAvaliacoes(): void {
    if (typeof document === 'undefined') {
      return;
    }
    const target = document.getElementById('avaliacoes');
    if (!target || typeof target.scrollIntoView !== 'function') {
      return;
    }
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }

  private agendarRolagemAvaliacoes(): void {
    if (this.scrollTimerId !== null) {
      clearTimeout(this.scrollTimerId);
    }
    this.scrollTimerId = setTimeout(() => {
      this.scrollTimerId = null;
      this.rolarParaAvaliacoes();
    }, 0);
  }

  formatPrice(value: number): string {
    return this.priceFormatter.format(value ?? 0);
  }

  irParaEdicaoAdmin(): void {
    const j = this.jogo();
    if (j) {
      this.router.navigate(['/admin/jogo-xadrez/editar', j.id]);
    }
  }

  logout(): void {
    this.authService.logout();
  }
}
