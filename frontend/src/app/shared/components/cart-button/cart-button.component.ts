import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatBadgeModule } from '@angular/material/badge';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../../core/services/auth.service';
import { CarrinhoService } from '../../../core/services/carrinho.service';

@Component({
  selector: 'app-cart-button',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule, MatBadgeModule, MatTooltipModule],
  template: `
    @if (!authService.isAdmin()) {
      <button
        mat-icon-button
        type="button"
        class="cart-icon-btn"
        (click)="abrirCarrinho()"
        [matTooltip]="tooltipText()"
        aria-label="Abrir carrinho de compras"
      >
        <mat-icon
          [matBadge]="carrinhoService.totalQuantidade()"
          [matBadgeHidden]="!authService.isAuthenticated() || carrinhoService.totalQuantidade() === 0"
          matBadgeColor="accent"
          matBadgeSize="small"
          aria-hidden="false"
        >
          shopping_cart
        </mat-icon>
      </button>
    }
  `,
  styles: [
    `
      .cart-icon-btn {
        color: inherit;
      }
    `
  ]
})
export class CartButtonComponent {
  readonly authService = inject(AuthService);
  readonly carrinhoService = inject(CarrinhoService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  tooltipText(): string {
    if (!this.authService.isAuthenticated()) {
      return 'Faça login para acessar seu carrinho';
    }
    const total = this.carrinhoService.totalQuantidade();
    return total > 0 ? `Carrinho (${total} ${total === 1 ? 'item' : 'itens'})` : 'Carrinho vazio';
  }

  abrirCarrinho(): void {
    if (this.authService.isAdmin()) {
      return;
    }

    if (!this.authService.isAuthenticated()) {
      this.snackBar.open('Faça login para acessar seu carrinho de compras.', 'Entrar', {
        duration: 4000,
        horizontalPosition: 'end',
        verticalPosition: 'top'
      });
      this.router.navigate(['/login']);
      return;
    }

    this.router.navigate(['/carrinho']);
  }
}
