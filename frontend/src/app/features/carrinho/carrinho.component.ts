import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';

import { AuthService } from '../../core/services/auth.service';
import { CarrinhoService } from '../../core/services/carrinho.service';
import { LoadingService } from '../../core/services/loading.service';
import { CarrinhoItemDTO } from '../../core/models/carrinho.model';
import { ProductImagePlaceholderComponent } from '../../shared/components/product-image-placeholder/product-image-placeholder.component';
import {
  ConfirmDialogComponent,
  ConfirmDialogData
} from '../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-carrinho',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatDividerModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatMenuModule,
    MatTooltipModule,
    MatDialogModule,
    ProductImagePlaceholderComponent
  ],
  templateUrl: './carrinho.component.html',
  styleUrls: ['./carrinho.component.css']
})
export class CarrinhoComponent implements OnInit {
  readonly authService = inject(AuthService);
  readonly carrinhoService = inject(CarrinhoService);
  readonly loadingService = inject(LoadingService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  private readonly priceFormatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });

  ngOnInit(): void {
    this.carrinhoService.carregarCarrinho();
  }

  recarregar(): void {
    this.carrinhoService.carregarCarrinho();
  }

  incrementar(item: CarrinhoItemDTO): void {
    if (!item.disponivel || item.quantidade >= item.estoqueDisponivel) {
      return;
    }
    this.carrinhoService.atualizarQuantidade(item.jogoId, item.quantidade + 1).subscribe();
  }

  decrementar(item: CarrinhoItemDTO): void {
    const novaQtd = item.quantidade - 1;
    if (novaQtd <= 0) {
      this.remover(item);
      return;
    }
    this.carrinhoService.atualizarQuantidade(item.jogoId, novaQtd).subscribe();
  }

  ajustarParaEstoqueMaximo(item: CarrinhoItemDTO): void {
    if (item.estoqueDisponivel <= 0) {
      this.remover(item);
      return;
    }
    this.carrinhoService.atualizarQuantidade(item.jogoId, item.estoqueDisponivel).subscribe();
  }

  remover(item: CarrinhoItemDTO): void {
    this.carrinhoService.removerItem(item.jogoId).subscribe();
  }

  confirmarLimparCarrinho(): void {
    const data: ConfirmDialogData = {
      titulo: 'Esvaziar carrinho',
      mensagem:
        'Deseja remover todos os produtos do seu carrinho? Esta ação será sincronizada em todos os seus dispositivos.',
      botaoConfirmar: 'Esvaziar',
      botaoCancelar: 'Cancelar'
    };

    const ref = this.dialog.open(ConfirmDialogComponent, {
      data,
      width: '420px',
      maxWidth: '95vw'
    });

    ref.afterClosed().subscribe((confirmed) => {
      if (confirmed) {
        this.carrinhoService.limparCarrinho().subscribe();
      }
    });
  }

  finalizarCompraEmBreve(): void {
    this.snackBar.open(
      'Fluxo de checkout em preparação. Seu carrinho permanece salvo na sua conta!',
      'OK',
      {
        duration: 4000,
        horizontalPosition: 'end',
        verticalPosition: 'top'
      }
    );
  }

  logout(): void {
    this.authService.logout();
  }

  formatPrice(value: number): string {
    return this.priceFormatter.format(value ?? 0);
  }

  isProcessando(jogoId: number): boolean {
    return this.carrinhoService.processandoJogoId() === jogoId;
  }

  formatarValidadeDias(): number | null {
    const segs = this.carrinhoService.carrinho().expiraEmSegundos;
    if (!segs || segs <= 0) {
      return null;
    }
    return Math.max(1, Math.ceil(segs / 86400));
  }
}
