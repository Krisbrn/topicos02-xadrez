import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatMenuModule } from '@angular/material/menu';
import { catchError, finalize, forkJoin, of } from 'rxjs';

import { JogoXadrezClienteDTO } from '../../core/models/catalogo-cliente.model';
import { TemaClienteDTO } from '../../core/models/tema.model';
import { CatalogoClienteService } from '../../core/services/catalogo-cliente.service';
import { AuthService } from '../../core/services/auth.service';
import { CarrinhoService } from '../../core/services/carrinho.service';
import { LoadingService } from '../../core/services/loading.service';
import { CartButtonComponent } from '../../shared/components/cart-button/cart-button.component';
import { ProductCardSpartanComponent } from '../../shared/components/product-card-spartan/product-card-spartan.component';
import {
  ProductCardItem,
  mapJogoToProductCard
} from '../../shared/components/product-card/product-card.model';
import { HeroClassicBannerComponent } from './hero-classic-banner/hero-classic-banner.component';

export interface PrateleiraTema {
  tema: TemaClienteDTO;
  jogos: JogoXadrezClienteDTO[];
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatMenuModule,
    CartButtonComponent,
    ProductCardSpartanComponent,
    HeroClassicBannerComponent
  ],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent implements OnInit {
  private readonly catalogoService = inject(CatalogoClienteService);
  private readonly router = inject(Router);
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

  readonly prateleirasPorTema = computed<PrateleiraTema[]>(() => {
    const listaJogos = this.jogos();
    return this.temas()
      .map((tema) => ({
        tema,
        jogos: listaJogos.filter((jogo) => jogo.tema?.slug === tema.slug)
      }))
      .filter((grupo) => grupo.jogos.length > 0);
  });

  readonly temaClassico = computed<TemaClienteDTO | null>(
    () => this.temas().find((tema) => tema.slug === 'classico') ?? null
  );

  readonly jogosClassicos = computed<JogoXadrezClienteDTO[]>(() =>
    this.jogos().filter((jogo) => jogo.tema?.slug === 'classico')
  );

  readonly catalogoPreview = computed(() => this.jogos().slice(0, 4));

  ngOnInit(): void {
    this.carregarCatalogo();
  }

  carregarCatalogo(): void {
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
            'Não foi possível carregar o catálogo de jogos no momento. Verifique se o servidor backend está em execução.'
          );
        }
      });
  }

  irParaPesquisa(event?: Event): void {
    if (event) {
      event.preventDefault();
    }
    const termo = this.searchTerm().trim();
    this.router.navigate(['/pesquisa'], {
      queryParams: termo ? { q: termo } : {}
    });
  }

  irParaSecao(id: string): void {
    const el = document.getElementById(id);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  comprarAgora(jogo: JogoXadrezClienteDTO): void {
    if (this.estaEsgotado(jogo) || this.authService.isAdmin()) {
      return;
    }
    this.carrinhoService.comprarAgora(jogo.id, 1).subscribe();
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

  logout(): void {
    this.authService.logout();
  }

  formatPrice(value: number): string {
    return this.priceFormatter.format(value ?? 0);
  }

  getRelogioBadge(jogo: JogoXadrezClienteDTO): string {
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

  getFabricantePrincipal(jogo: JogoXadrezClienteDTO): string {
    return (
      jogo.tabuleiro?.fabricante?.nome ||
      jogo.kitPeca?.fabricante?.nome ||
      'Gambito Store'
    );
  }

  contarJogosPorTema(slug: string): number {
    return this.jogos().filter((j) => j.tema?.slug === slug).length;
  }

  toPrateleiraCardItem(jogo: JogoXadrezClienteDTO, tema: TemaClienteDTO): ProductCardItem {
    return mapJogoToProductCard(jogo, {
      showThemeBadge: true,
      themeOverride: tema,
      showBoardBadge: true,
      showClockBadge: false,
      showBrand: true
    });
  }

  toCatalogoCardItem(jogo: JogoXadrezClienteDTO): ProductCardItem {
    return mapJogoToProductCard(jogo, {
      showThemeBadge: false,
      showBoardBadge: true,
      showClockBadge: true,
      showBrand: true
    });
  }
}
