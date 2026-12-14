import { Component, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { KitPecaResponseDTO } from '../../../../core/models/kit-peca.model';
import { RelogioResponseDTO } from '../../../../core/models/relogio.model';
import { TabuleiroResponseDTO } from '../../../../core/models/tabuleiro.model';
import { TemaResponseDTO } from '../../../../core/models/tema.model';
import { StarRatingComponent } from '../../../../shared/components/star-rating/star-rating.component';
import {
  JogoImagePreviewState,
  PRODUCT_CARD_ASPECT_RATIO,
  calculateCropCssPosition
} from '../../../../shared/utils/image-crop.utils';

@Component({
  selector: 'app-jogo-card-preview',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    StarRatingComponent
  ],
  templateUrl: './jogo-card-preview.component.html',
  styleUrls: ['./jogo-card-preview.component.css']
})
export class JogoCardPreviewComponent {
  readonly nome = input<string>('');
  readonly preco = input<number | null>(null);
  readonly descricao = input<string>('');
  readonly estoqueDisponivel = input<number | null>(null);
  readonly tema = input<TemaResponseDTO | null>(null);
  readonly tabuleiro = input<TabuleiroResponseDTO | null>(null);
  readonly kitPeca = input<KitPecaResponseDTO | null>(null);
  readonly relogio = input<RelogioResponseDTO | null>(null);
  readonly imagePreview = input<JogoImagePreviewState | null>(null);

  private readonly priceFormatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });

  readonly displayName = computed(() => {
    const trimmed = (this.nome() || '').trim();
    return trimmed || 'Nome do Jogo de Xadrez';
  });

  readonly displayDescription = computed(() => {
    const trimmed = (this.descricao() || '').trim();
    return trimmed || 'A descrição do jogo aparecerá aqui com até duas linhas no card da loja.';
  });

  readonly formattedPrice = computed(() => {
    const value = this.preco();
    const numeric = typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0;
    return this.priceFormatter.format(numeric);
  });

  readonly fabricantePrincipal = computed(() => {
    return (
      this.tabuleiro()?.fabricante?.nome ||
      this.kitPeca()?.fabricante?.nome ||
      'Gambito Store'
    );
  });

  readonly relogioBadge = computed(() => {
    const rel = this.relogio();
    if (!rel) {
      return 'Sem relógio';
    }
    if (rel.relogioDigital) {
      return 'Relógio Digital';
    }
    if (rel.relogioAnalogico) {
      return 'Relógio Analógico';
    }
    return 'Com Relógio';
  });

  readonly esgotado = computed(() => {
    const estoque = this.estoqueDisponivel();
    return estoque !== null && Number.isFinite(estoque) && estoque <= 0;
  });

  readonly imageUrl = computed(() => this.imagePreview()?.imageUrl ?? null);

  readonly cropCss = computed(() => {
    const preview = this.imagePreview();
    if (!preview?.imageUrl || !preview.naturalDimensions) {
      return null;
    }
    return calculateCropCssPosition(
      preview.naturalDimensions,
      preview.cropState,
      PRODUCT_CARD_ASPECT_RATIO
    );
  });
}
