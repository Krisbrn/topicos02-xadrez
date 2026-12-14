import { Component, computed, input, output } from '@angular/core';
import { RouterModule } from '@angular/router';
import { StarRatingComponent } from '../star-rating/star-rating.component';

@Component({
  selector: 'app-product-rating-link',
  standalone: true,
  imports: [RouterModule, StarRatingComponent],
  template: `
    <a
      class="product-rating-link"
      [routerLink]="['/produtos', jogoId()]"
      fragment="avaliacoes"
      [attr.aria-label]="ariaLabel()"
      (click)="ratingClick.emit()"
    >
      <app-star-rating
        [value]="mediaNormalizada()"
        [readonly]="true"
        [showValue]="totalNormalizado() > 0"
        [count]="totalNormalizado()"
        emptyText="Sem avaliações"
        [size]="size()"
      ></app-star-rating>
    </a>
  `,
  styles: [
    `
      :host {
        position: relative;
        z-index: 2;
        display: inline-flex;
        max-width: 100%;
      }

      .product-rating-link {
        display: inline-flex;
        align-items: center;
        max-width: 100%;
        text-decoration: none;
        color: inherit;
        border-radius: 6px;
        padding: 2px 4px;
        margin: 2px 0 4px -4px;
        transition: background-color 0.15s ease;
      }

      .product-rating-link:hover {
        background-color: rgba(2, 132, 199, 0.08);
        --star-rating-meta-color: #0369a1;
        --star-rating-meta-decoration: underline;
      }

      .product-rating-link:focus-visible {
        outline: 2px solid #0284c7;
        outline-offset: 2px;
      }

      @media (prefers-reduced-motion: reduce) {
        .product-rating-link {
          transition: none;
        }
      }
    `
  ]
})
export class ProductRatingLinkComponent {
  readonly jogoId = input.required<number>();
  readonly jogoNome = input<string>('');
  readonly media = input<number | null | undefined>(0);
  readonly total = input<number | null | undefined>(0);
  readonly size = input<'sm' | 'md'>('sm');

  readonly ratingClick = output<void>();

  readonly totalNormalizado = computed(() => {
    const val = this.total();
    return typeof val === 'number' && !Number.isNaN(val) && val > 0 ? Math.trunc(val) : 0;
  });

  readonly mediaNormalizada = computed(() => {
    const val = this.media();
    return typeof val === 'number' && !Number.isNaN(val) && val > 0 ? val : 0;
  });

  readonly ariaLabel = computed(() => {
    const nome = this.jogoNome().trim();
    const destino = nome ? `Ver avaliações de ${nome}` : 'Ver avaliações do produto';
    const total = this.totalNormalizado();
    if (total === 0) {
      return `${destino} — sem avaliações`;
    }
    const nota = this.mediaNormalizada().toFixed(1);
    const sufixo = total === 1 ? 'avaliação' : 'avaliações';
    return `${destino}: nota ${nota} de 5 em ${total} ${sufixo}`;
  });
}
