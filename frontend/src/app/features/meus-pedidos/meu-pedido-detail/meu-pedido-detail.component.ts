import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, finalize, forkJoin, of } from 'rxjs';

import { MeService } from '../../../core/services/me.service';
import { LoadingService } from '../../../core/services/loading.service';
import { PedidoResponseDTO, PedidoStatus } from '../../../core/models/pedido.model';
import { PagamentoResponseDTO } from '../../../core/models/pagamento.model';
import {
  ConfirmDialogComponent,
  ConfirmDialogData
} from '../../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-meu-pedido-detail',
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
    MatDialogModule
  ],
  templateUrl: './meu-pedido-detail.component.html',
  styleUrls: ['./meu-pedido-detail.component.css']
})
export class MeuPedidoDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly meService = inject(MeService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  readonly loadingService = inject(LoadingService);

  private readonly priceFormatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });

  readonly pedido = signal<PedidoResponseDTO | null>(null);
  readonly pagamento = signal<PagamentoResponseDTO | null>(null);
  readonly carregando = signal<boolean>(true);
  readonly cancelando = signal<boolean>(false);
  readonly erro = signal<string | null>(null);
  readonly recemConfirmado = signal<boolean>(false);

  readonly podeCancelar = computed(() => {
    const st = this.pedido()?.status;
    return st === 'AGUARDANDO_PAGAMENTO' || st === 'PAGO';
  });

  ngOnInit(): void {
    this.recemConfirmado.set(this.route.snapshot.queryParamMap.get('confirmado') === 'true');
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id || Number.isNaN(id)) {
      this.erro.set('Identificador de pedido inválido.');
      this.carregando.set(false);
      return;
    }
    this.carregarDetalhes(id);
  }

  carregarDetalhes(id: number): void {
    this.carregando.set(true);
    this.erro.set(null);

    forkJoin({
      pedido: this.meService.obterMeuPedido(id),
      pagamento: this.meService.obterPagamentoDoPedido(id).pipe(catchError(() => of(null)))
    })
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: ({ pedido, pagamento }) => {
          this.pedido.set(pedido);
          this.pagamento.set(pagamento);
        },
        error: () => {
          this.erro.set('Pedido não encontrado ou sem permissão de acesso.');
        }
      });
  }

  copiarTexto(texto: string | null | undefined, label: string): void {
    if (!texto) {
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(texto).then(() => {
        this.snackBar.open(`${label} copiado para a área de transferência!`, 'OK', {
          duration: 2500
        });
      });
    }
  }

  confirmarCancelamento(): void {
    const p = this.pedido();
    if (!p || !this.podeCancelar()) {
      return;
    }

    const data: ConfirmDialogData = {
      titulo: `Cancelar Pedido #${p.id}`,
      mensagem:
        'Deseja realmente cancelar este pedido? Os itens serão devolvidos ao estoque da loja.',
      botaoConfirmar: 'Cancelar pedido',
      botaoCancelar: 'Manter pedido'
    };

    const ref = this.dialog.open(ConfirmDialogComponent, {
      data,
      width: '420px',
      maxWidth: '95vw'
    });

    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) {
        return;
      }
      this.cancelando.set(true);
      this.meService
        .cancelarMeuPedido(p.id)
        .pipe(finalize(() => this.cancelando.set(false)))
        .subscribe({
          next: () => {
            this.snackBar.open(`Pedido #${p.id} cancelado com sucesso.`, 'Fechar', {
              duration: 3500
            });
            this.carregarDetalhes(p.id);
          }
        });
    });
  }

  formatPrice(value: number | null | undefined): string {
    return this.priceFormatter.format(value ?? 0);
  }

  statusLabel(status: PedidoStatus): string {
    switch (status) {
      case 'AGUARDANDO_PAGAMENTO':
        return 'Aguardando Pagamento';
      case 'PAGO':
        return 'Pago';
      case 'ENVIADO_PARA_ENTREGA':
        return 'Enviado para Entrega';
      case 'ENTREGUE':
        return 'Entregue';
      case 'CANCELADO':
        return 'Cancelado';
      case 'ESTORNADO':
        return 'Estornado';
      default:
        return status;
    }
  }

  tipoPagamentoLabel(tipo: string | undefined): string {
    switch (tipo) {
      case 'PIX':
        return 'PIX';
      case 'BOLETO':
        return 'Boleto Bancário';
      case 'CARTAO_CREDITO':
        return 'Cartão de Crédito';
      case 'CARTAO_DEBITO':
        return 'Cartão de Débito';
      default:
        return tipo || 'Não informado';
    }
  }
}
