import { Component, OnInit, inject } from '@angular/core';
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

import { PedidoItemResponseDTO, PedidoResponseDTO } from '../../../core/models/pedido.model';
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

  pedidoId!: number;
  pedido: PedidoResponseDTO | null = null;
  isLoading = false;
  isSimulating = false;

  displayedColumns: string[] = ['jogoNome', 'quantidade', 'precoUnitario', 'totalItem'];

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.pedidoId = Number(idParam);
      this.carregarPedido();
    }
  }

  carregarPedido(): void {
    this.isLoading = true;
    this.pedidoService.findById(this.pedidoId).subscribe({
      next: (dados) => {
        this.pedido = dados;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  simularConfirmacao(): void {
    this.isSimulating = true;
    this.pagamentoService.simularConfirmacao(this.pedidoId).subscribe({
      next: () => {
        this.snackBar.open('Pagamento confirmado com sucesso! Pedido atualizado para PAGO.', 'OK', { duration: 4000 });
        this.isSimulating = false;
        this.carregarPedido();
      },
      error: () => {
        this.isSimulating = false;
      }
    });
  }

  simularRecusa(): void {
    this.isSimulating = true;
    this.pagamentoService.simularRecusa(this.pedidoId).subscribe({
      next: () => {
        this.snackBar.open('Pagamento recusado com sucesso.', 'OK', { duration: 4000 });
        this.isSimulating = false;
        this.carregarPedido();
      },
      error: () => {
        this.isSimulating = false;
      }
    });
  }

  simularEstorno(): void {
    this.isSimulating = true;
    this.pagamentoService.simularEstorno(this.pedidoId).subscribe({
      next: () => {
        this.snackBar.open('Estorno simulado com sucesso! Pedido cancelado.', 'OK', { duration: 4000 });
        this.isSimulating = false;
        this.carregarPedido();
      },
      error: () => {
        this.isSimulating = false;
      }
    });
  }
}

