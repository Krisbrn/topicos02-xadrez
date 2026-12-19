import { Component, computed, inject, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  tablerHeartPlus,
  tablerPencil,
  tablerShoppingBag,
  tablerShoppingCartOff,
  tablerShoppingCartPlus,
  tablerTrash
} from '@ng-icons/tabler-icons';
import { tablerHeartFill } from '@ng-icons/tabler-icons/fill';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { AuthService } from '../../../core/services/auth.service';
import { ListaDesejosService } from '../../../core/services/lista-desejos.service';
import { ProductImagePlaceholderComponent } from '../product-image-placeholder/product-image-placeholder.component';
import { ProductRatingLinkComponent } from '../product-rating-link/product-rating-link.component';
import {
  ProductCardItem,
  formatProductPrice,
  isProductOutOfStock
} from '../product-card/product-card.model';

@Component({
  selector: 'app-product-card-spartan',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    NgIcon,
    HlmCardImports,
    HlmButtonImports,
    HlmBadgeImports,
    ProductImagePlaceholderComponent,
    ProductRatingLinkComponent
  ],
  viewProviders: [
    provideIcons({
      tablerHeartPlus,
      tablerHeartFill,
      tablerShoppingBag,
      tablerShoppingCartPlus,
      tablerShoppingCartOff,
      tablerTrash,
      tablerPencil
    })
  ],
  templateUrl: './product-card-spartan.component.html',
  styleUrls: ['./product-card-spartan.component.css']
})
export class ProductCardSpartanComponent {
  readonly authService = inject(AuthService);
  readonly listaDesejosService = inject(ListaDesejosService);

  readonly item = input.required<ProductCardItem>();
  readonly variant = input<'catalog' | 'wishlist'>('catalog');
  readonly isAdmin = input<boolean>(false);
  readonly processando = input<boolean>(false);
  readonly showWishlist = input<boolean>(true);
  readonly showRemoveWishlist = input<boolean>(false);

  readonly comprar = output<void>();
  readonly adicionarAoCarrinho = output<void>();
  readonly removerWishlist = output<void>();

  readonly esgotado = computed(() => isProductOutOfStock(this.item()));
  readonly precoFormatado = computed(() => formatProductPrice(this.item().preco));
  readonly favorito = computed(() => this.listaDesejosService.idsFavoritos().has(this.item().id));
  readonly processandoWishlist = computed(
    () => this.listaDesejosService.processandoJogoId() === this.item().id
  );

  readonly wishlistAriaLabel = computed(() => {
    const nome = this.item().nome.trim();
    if (this.favorito()) {
      return nome ? `Remover ${nome} da lista de desejos` : 'Remover da lista de desejos';
    }
    return nome ? `Salvar ${nome} na lista de desejos` : 'Salvar na lista de desejos';
  });

  readonly wishlistTitle = computed(() => {
    if (!this.authService.isAuthenticated()) {
      return 'Entre para salvar na lista de desejos';
    }
    return this.favorito() ? 'Remover da lista de desejos' : 'Adicionar à lista de desejos';
  });

  toggleWishlist(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.listaDesejosService.alternar(this.item().id).subscribe();
  }

  onComprar(event: Event): void {
    event.stopPropagation();
    this.comprar.emit();
  }

  onAdicionarAoCarrinho(event: Event): void {
    event.stopPropagation();
    this.adicionarAoCarrinho.emit();
  }

  onRemoverWishlist(event: Event): void {
    event.stopPropagation();
    this.removerWishlist.emit();
  }
}
