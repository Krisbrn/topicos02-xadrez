import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRippleModule } from '@angular/material/core';
import { MatTooltipModule } from '@angular/material/tooltip';

import { AuthService } from '../../core/services/auth.service';
import { CarrinhoService } from '../../core/services/carrinho.service';
import { ListaDesejosService } from '../../core/services/lista-desejos.service';
import { LoadingService } from '../../core/services/loading.service';
import { JogoDesejoDTO } from '../../core/models/lista-desejos.model';
import { CartButtonComponent } from '../../shared/components/cart-button/cart-button.component';
import { ProductImagePlaceholderComponent } from '../../shared/components/product-image-placeholder/product-image-placeholder.component';
import { ProductRatingLinkComponent } from '../../shared/components/product-rating-link/product-rating-link.component';

@Component({
  selector: 'app-lista-desejos',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatMenuModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatRippleModule,
    MatTooltipModule,
    CartButtonComponent,
    ProductImagePlaceholderComponent,
    ProductRatingLinkComponent
  ],
  templateUrl: './lista-desejos.component.html',
  styleUrls: ['./lista-desejos.component.css']
})
export class ListaDesejosComponent implements OnInit {
  readonly authService = inject(AuthService);
  readonly carrinhoService = inject(CarrinhoService);
  readonly listaDesejosService = inject(ListaDesejosService);
  readonly loadingService = inject(LoadingService);

  private readonly priceFormatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });

  ngOnInit(): void {
    this.recarregar();
  }

  recarregar(): void {
    void this.listaDesejosService.carregarLista();
  }

  comprarAgora(jogo: JogoDesejoDTO): void {
    this.carrinhoService.comprarAgora(jogo.id, 1).subscribe();
  }

  adicionarAoCarrinho(jogo: JogoDesejoDTO): void {
    this.carrinhoService.adicionarItem(jogo.id, 1).subscribe();
  }

  remover(jogo: JogoDesejoDTO): void {
    this.listaDesejosService.remover(jogo.id).subscribe();
  }

  formatPrice(value: number | null | undefined): string {
    return this.priceFormatter.format(value ?? 0);
  }

  logout(): void {
    this.authService.logout();
  }
}
