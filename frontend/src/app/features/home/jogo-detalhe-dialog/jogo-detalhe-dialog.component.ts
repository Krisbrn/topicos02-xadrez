import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatTabsModule } from '@angular/material/tabs';
import { MatDividerModule } from '@angular/material/divider';
import { MatListModule } from '@angular/material/list';
import {
  ItemKitClienteDTO,
  JogoXadrezClienteDTO
} from '../../../core/models/catalogo-cliente.model';
import { AuthService } from '../../../core/services/auth.service';
import { CarrinhoService } from '../../../core/services/carrinho.service';
import { ProductImagePlaceholderComponent } from '../../../shared/components/product-image-placeholder/product-image-placeholder.component';
import { StarRatingComponent } from '../../../shared/components/star-rating/star-rating.component';

@Component({
  selector: 'app-jogo-detalhe-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatTabsModule,
    MatDividerModule,
    MatListModule,
    ProductImagePlaceholderComponent,
    StarRatingComponent
  ],
  templateUrl: './jogo-detalhe-dialog.component.html',
  styleUrls: ['./jogo-detalhe-dialog.component.css']
})
export class JogoDetalheDialogComponent {
  readonly dialogRef = inject(MatDialogRef<JogoDetalheDialogComponent>);
  readonly jogo = inject<JogoXadrezClienteDTO>(MAT_DIALOG_DATA);
  readonly authService = inject(AuthService);
  readonly carrinhoService = inject(CarrinhoService);
  private readonly router = inject(Router);

  readonly quantidade = signal<number>(1);

  private readonly priceFormatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });

  get estoqueDisponivel(): number | null {
    return this.jogo.estoqueDisponivel !== undefined ? this.jogo.estoqueDisponivel : null;
  }

  get estaEsgotado(): boolean {
    return this.estoqueDisponivel !== null && this.estoqueDisponivel <= 0;
  }

  incrementarQuantidade(): void {
    const limite = this.estoqueDisponivel ?? 99;
    if (this.quantidade() < limite) {
      this.quantidade.update((q) => q + 1);
    }
  }

  decrementarQuantidade(): void {
    if (this.quantidade() > 1) {
      this.quantidade.update((q) => q - 1);
    }
  }

  adicionarAoCarrinho(): void {
    if (this.estaEsgotado || this.authService.isAdmin()) {
      return;
    }
    this.carrinhoService.adicionarItem(this.jogo.id, this.quantidade()).subscribe((res) => {
      if (res) {
        this.dialogRef.close();
      }
    });
  }

  editarNoAdmin(): void {
    this.dialogRef.close();
    this.router.navigate(['/admin/jogo-xadrez/editar', this.jogo.id]);
  }

  formatPrice(value: number): string {
    return this.priceFormatter.format(value ?? 0);
  }

  get totalPecas(): number {
    const itens = this.jogo.kitPeca?.itens ?? [];
    return itens.reduce((acc, item) => acc + (item.quantidade || 0), 0);
  }

  get itensBrancos(): ItemKitClienteDTO[] {
    return (this.jogo.kitPeca?.itens ?? []).filter((item) =>
      (item.peca.cor || '').toLowerCase().startsWith('branc')
    );
  }

  get itensPretos(): ItemKitClienteDTO[] {
    return (this.jogo.kitPeca?.itens ?? []).filter((item) =>
      (item.peca.cor || '').toLowerCase().startsWith('pret')
    );
  }

  get outrosItens(): ItemKitClienteDTO[] {
    return (this.jogo.kitPeca?.itens ?? []).filter((item) => {
      const cor = (item.peca.cor || '').toLowerCase();
      return !cor.startsWith('branc') && !cor.startsWith('pret');
    });
  }

  get tipoRelogioLabel(): string {
    if (!this.jogo.relogio) {
      return 'Sem relógio';
    }
    if (this.jogo.relogio.relogioDigital) {
      return 'Relógio Digital';
    }
    if (this.jogo.relogio.relogioAnalogico) {
      return 'Relógio Analógico';
    }
    return 'Relógio';
  }

  abrirVitrineTema(): void {
    const slug = this.jogo.tema?.slug;
    if (!slug) {
      return;
    }
    this.dialogRef.close();
    this.router.navigate(['/temas', slug]);
  }

  abrirPaginaProduto(): void {
    this.dialogRef.close();
    this.router.navigate(['/produtos', this.jogo.id]);
  }

  fechar(): void {
    this.dialogRef.close();
  }
}
