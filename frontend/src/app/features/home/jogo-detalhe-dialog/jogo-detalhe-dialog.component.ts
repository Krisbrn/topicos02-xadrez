import { Component, inject } from '@angular/core';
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
import { ProductImagePlaceholderComponent } from '../../../shared/components/product-image-placeholder/product-image-placeholder.component';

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
    ProductImagePlaceholderComponent
  ],
  templateUrl: './jogo-detalhe-dialog.component.html',
  styleUrls: ['./jogo-detalhe-dialog.component.css']
})
export class JogoDetalheDialogComponent {
  readonly dialogRef = inject(MatDialogRef<JogoDetalheDialogComponent>);
  readonly jogo = inject<JogoXadrezClienteDTO>(MAT_DIALOG_DATA);
  private readonly router = inject(Router);

  private readonly priceFormatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });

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

  fechar(): void {
    this.dialogRef.close();
  }
}
