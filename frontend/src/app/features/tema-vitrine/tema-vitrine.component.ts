import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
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

@Component({
  selector: 'app-tema-vitrine',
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
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatDialogModule,
    ProductImagePlaceholderComponent,
    CartButtonComponent,
    WishlistButtonComponent,
    StarRatingComponent
  ],
  templateUrl: './tema-vitrine.component.html',
  styleUrls: ['./tema-vitrine.component.css']
})
export class TemaVitrineComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly catalogoService = inject(CatalogoClienteService);
  private readonly dialog = inject(MatDialog);
  readonly authService = inject(AuthService);
  readonly carrinhoService = inject(CarrinhoService);
  readonly loadingService = inject(LoadingService);

  private readonly priceFormatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });

  readonly tema = signal<TemaClienteDTO | null>(null);
  readonly outrosTemas = signal<TemaClienteDTO[]>([]);
  readonly jogos = signal<JogoXadrezClienteDTO[]>([]);
  readonly carregando = signal<boolean>(true);
  readonly naoEncontrado = signal<boolean>(false);

  readonly searchTerm = signal<string>('');
  readonly sortBy = signal<'DESTAQUE' | 'MENOR_PRECO' | 'MAIOR_PRECO' | 'NOME_ASC'>('DESTAQUE');

  readonly jogosFiltrados = computed(() => {
    const termos = normalizeText(this.searchTerm())
      .split(/\s+/)
      .filter((t) => t.length > 0);

    const filtrados = this.jogos().filter((jogo) => {
      if (termos.length === 0) {
        return true;
      }
      const personagens = (jogo.kitPeca?.itens ?? [])
        .map((i) => i.peca.personagem)
        .filter(Boolean)
        .join(' ');
      const corpus = normalizeText(
        [
          jogo.nome,
          jogo.descricao,
          jogo.tabuleiro?.nomeTematico,
          jogo.tabuleiro?.material?.nome,
          jogo.kitPeca?.nome,
          personagens
        ].join(' ')
      );
      return termos.every((t) => corpus.includes(t));
    });

    const copia = [...filtrados];
    switch (this.sortBy()) {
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

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const slug = params.get('slug');
      if (slug) {
        this.carregarVitrine(slug);
      } else {
        this.naoEncontrado.set(true);
        this.carregando.set(false);
      }
    });
  }

  carregarVitrine(slug: string): void {
    this.carregando.set(true);
    this.naoEncontrado.set(false);
    this.searchTerm.set('');

    forkJoin({
      tema: this.catalogoService.findTemaBySlug(slug),
      jogos: this.catalogoService.findJogosByTemaSlug(slug),
      todosTemas: this.catalogoService.findAllTemas().pipe(catchError(() => of([])))
    })
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: ({ tema, jogos, todosTemas }) => {
          this.tema.set(tema);
          this.jogos.set(Array.isArray(jogos) ? jogos : []);
          this.outrosTemas.set(Array.isArray(todosTemas) ? todosTemas : []);
        },
        error: () => {
          this.tema.set(null);
          this.jogos.set([]);
          this.naoEncontrado.set(true);
        }
      });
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
}
