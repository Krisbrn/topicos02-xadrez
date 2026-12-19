import { Component, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

import { JogoXadrezClienteDTO } from '../../../core/models/catalogo-cliente.model';
import { TemaClienteDTO } from '../../../core/models/tema.model';
import { resolveImageUrl } from '../../../shared/utils/image-url.utils';

@Component({
  selector: 'app-hero-classic-banner',
  standalone: true,
  imports: [CommonModule, RouterModule, MatButtonModule, MatCardModule, MatIconModule],
  templateUrl: './hero-classic-banner.component.html',
  styleUrls: ['./hero-classic-banner.component.css']
})
export class HeroClassicBannerComponent {
  readonly tema = input<TemaClienteDTO | null>(null);
  readonly jogosClassicos = input<JogoXadrezClienteDTO[]>([]);

  private readonly priceFormatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });

  readonly temaSlug = computed(() => this.tema()?.slug || 'classico');

  readonly corDestaque = computed(() => this.tema()?.corDestaque || '#1976d2');

  readonly descricao = computed(() => {
    const desc = this.tema()?.descricao?.trim();
    return (
      desc ||
      'Conjuntos tradicionais de torneio e coleção em madeira nobre, mármore e acabamentos artesanais.'
    );
  });

  readonly jogosDestaque = computed(() => this.jogosClassicos().slice(0, 3));

  readonly jogoComImagem = computed(
    () => this.jogosClassicos().find((jogo) => Boolean(jogo.imagemUrl)) ?? null
  );

  readonly showcaseImageUrl = computed(() => {
    const temaImg = resolveImageUrl(this.tema()?.imagemUrl);
    if (temaImg) {
      return temaImg;
    }
    return resolveImageUrl(this.jogoComImagem()?.imagemUrl);
  });

  readonly menorPrecoFormatado = computed(() => {
    const lista = this.jogosClassicos();
    if (lista.length === 0) {
      return null;
    }
    const min = Math.min(...lista.map((item) => item.preco));
    return Number.isFinite(min) ? this.priceFormatter.format(min) : null;
  });

  readonly totalJogos = computed(() => this.jogosClassicos().length);

  formatPrice(value: number): string {
    return this.priceFormatter.format(value ?? 0);
  }
}
