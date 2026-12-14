import { Component, computed, inject, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthService } from '../../../core/services/auth.service';
import { ListaDesejosService } from '../../../core/services/lista-desejos.service';

@Component({
  selector: 'app-wishlist-button',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule, MatTooltipModule],
  template: `
    @if (!authService.isAdmin()) {
      @if (variant() === 'button') {
        <button
          mat-stroked-button
          type="button"
          class="wishlist-full-btn"
          [class.is-favorito]="favorito()"
          [disabled]="processando()"
          [attr.aria-pressed]="favorito()"
          [attr.aria-label]="ariaLabel()"
          (click)="onToggle($event)"
        >
          <mat-icon matButtonIcon>{{ favorito() ? 'favorite' : 'favorite_border' }}</mat-icon>
          <span>{{ favorito() ? 'Salvo na lista de desejos' : 'Salvar na lista de desejos' }}</span>
        </button>
      } @else {
        <button
          mat-icon-button
          type="button"
          class="wishlist-icon-btn"
          [class.is-favorito]="favorito()"
          [disabled]="processando()"
          [matTooltip]="tooltipText()"
          [attr.aria-pressed]="favorito()"
          [attr.aria-label]="ariaLabel()"
          (click)="onToggle($event)"
        >
          <mat-icon>{{ favorito() ? 'favorite' : 'favorite_border' }}</mat-icon>
        </button>
      }
    }
  `,
  styles: [
    `
      .wishlist-icon-btn {
        color: #64748b;
        background: rgba(255, 255, 255, 0.92);
        box-shadow: 0 1px 4px rgba(15, 23, 42, 0.14);
        transition: color 0.18s ease, transform 0.15s ease, background-color 0.18s ease;
      }

      .wishlist-icon-btn:hover {
        color: #e11d48;
        background: #ffffff;
        transform: scale(1.05);
      }

      .wishlist-icon-btn.is-favorito {
        color: #e11d48;
      }

      .wishlist-full-btn {
        border-color: #cbd5e1;
        color: #334155;
      }

      .wishlist-full-btn.is-favorito {
        border-color: #fda4af;
        background-color: #fff1f2;
        color: #be123c;
      }

      .wishlist-full-btn.is-favorito mat-icon {
        color: #e11d48;
      }
    `
  ]
})
export class WishlistButtonComponent {
  readonly authService = inject(AuthService);
  readonly listaDesejosService = inject(ListaDesejosService);

  readonly jogoId = input.required<number>();
  readonly jogoNome = input<string>('');
  readonly variant = input<'icon' | 'button'>('icon');

  readonly favorito = computed(() => this.listaDesejosService.idsFavoritos().has(this.jogoId()));
  readonly processando = computed(() => this.listaDesejosService.processandoJogoId() === this.jogoId());

  readonly tooltipText = computed(() => {
    if (!this.authService.isAuthenticated()) {
      return 'Entre para salvar na lista de desejos';
    }
    return this.favorito() ? 'Remover da lista de desejos' : 'Adicionar à lista de desejos';
  });

  readonly ariaLabel = computed(() => {
    const nome = this.jogoNome().trim();
    if (this.favorito()) {
      return nome ? `Remover ${nome} da lista de desejos` : 'Remover da lista de desejos';
    }
    return nome ? `Salvar ${nome} na lista de desejos` : 'Salvar na lista de desejos';
  });

  onToggle(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.listaDesejosService.alternar(this.jogoId()).subscribe();
  }
}
