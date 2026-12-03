import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { finalize } from 'rxjs';

import { PedidoResponseDTO, PedidoStatus } from '../../../core/models/pedido.model';
import { PedidoService } from '../../../core/services/pedido.service';
import { PagamentoService } from '../../../core/services/pagamento.service';

@Component({
  selector: 'app-pedido-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatChipsModule,
    MatDividerModule,
    MatTooltipModule
  ],
  templateUrl: './pedido-detail.component.html',
  styleUrls: ['./pedido-detail.component.css']
})
export class PedidoDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly pedidoService = inject(PedidoService);
  private readonly pagamentoService = inject(PagamentoService);
  private readonly snackBar = inject(MatSnackBar);

  readonly pedidoId = signal<number>(0);
  readonly pedido = signal<PedidoResponseDTO | null>(null);
  readonly isLoading = signal<boolean>(false);
  readonly isSimulating = signal<boolean>(false);
  readonly erro = signal<string | null>(null);

  displayedColumns: string[] = ['jogoNome', 'quantidade', 'precoUnitario', 'totalItem'];

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      if (id && !Number.isNaN(id)) {
        this.pedidoId.set(id);
        this.carregarPedido();
      } else {
        this.erro.set('Identificador de pedido inválido.');
      }
    });
  }

  carregarPedido(): void {
    const id = this.pedidoId();
    if (!id) {
      return;
    }
    this.isLoading.set(true);
    this.erro.set(null);

    this.pedidoService
      .findById(id)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (dados) => {
          this.pedido.set(dados);
        },
        error: () => {
          this.erro.set('Não foi possível carregar os detalhes deste pedido.');
        }
      });
  }

  simularConfirmacao(): void {
    this.isSimulating.set(true);
    this.pagamentoService
      .simularConfirmacao(this.pedidoId())
      .pipe(finalize(() => this.isSimulating.set(false)))
      .subscribe({
        next: () => {
          this.snackBar.open('Pagamento confirmado com sucesso! Pedido atualizado para PAGO.', 'OK', { duration: 4000 });
          this.carregarPedido();
        }
      });
  }

  simularRecusa(): void {
    this.isSimulating.set(true);
    this.pagamentoService
      .simularRecusa(this.pedidoId())
      .pipe(finalize(() => this.isSimulating.set(false)))
      .subscribe({
        next: () => {
          this.snackBar.open('Pagamento recusado com sucesso.', 'OK', { duration: 4000 });
          this.carregarPedido();
        }
      });
  }

  simularEstorno(): void {
    this.isSimulating.set(true);
    this.pagamentoService
      .simularEstorno(this.pedidoId())
      .pipe(finalize(() => this.isSimulating.set(false)))
      .subscribe({
        next: () => {
          this.snackBar.open('Estorno simulado com sucesso! Pedido cancelado.', 'OK', { duration: 4000 });
          this.carregarPedido();
        }
      });
  }

  atualizarStatusEntrega(novoStatus: PedidoStatus): void {
    this.isSimulating.set(true);
    this.pedidoService
      .updateStatus(this.pedidoId(), novoStatus)
      .pipe(finalize(() => this.isSimulating.set(false)))
      .subscribe({
        next: (atualizado) => {
          this.pedido.set(atualizado);
          const label = novoStatus === 'ENTREGUE' ? 'ENTREGUE (cliente liberado para avaliar)' : 'ENVIADO_PARA_ENTREGA';
          this.snackBar.open(`Status do pedido atualizado para ${label}.`, 'OK', { duration: 4000 });
        }
      });
  }
}

