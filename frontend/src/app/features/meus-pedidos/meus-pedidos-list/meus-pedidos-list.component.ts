import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { finalize } from 'rxjs';

import { AuthService } from '../../../core/services/auth.service';
import { MeService } from '../../../core/services/me.service';
import { LoadingService } from '../../../core/services/loading.service';
import { PedidoResponseDTO, PedidoStatus } from '../../../core/models/pedido.model';
import { CartButtonComponent } from '../../../shared/components/cart-button/cart-button.component';

@Component({
  selector: 'app-meus-pedidos-list',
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
    CartButtonComponent
  ],
  templateUrl: './meus-pedidos-list.component.html',
  styleUrls: ['./meus-pedidos-list.component.css']
})
export class MeusPedidosListComponent implements OnInit {
  private readonly meService = inject(MeService);
  readonly authService = inject(AuthService);
  readonly loadingService = inject(LoadingService);

  private readonly priceFormatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });

  readonly pedidos = signal<PedidoResponseDTO[]>([]);
  readonly carregando = signal<boolean>(true);
  readonly erro = signal<string | null>(null);

  ngOnInit(): void {
    this.carregarPedidos();
  }

  carregarPedidos(): void {
    this.carregando.set(true);
    this.erro.set(null);

    this.meService
      .listarMeusPedidos(0, 50)
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: (lista) => {
          this.pedidos.set(Array.isArray(lista) ? lista : []);
        },
        error: () => {
          this.erro.set('Não foi possível carregar seus pedidos no momento.');
        }
      });
  }

  formatPrice(value: number | null | undefined): string {
    return this.priceFormatter.format(value ?? 0);
  }

  totalUnidades(pedido: PedidoResponseDTO): number {
    return (pedido.items ?? []).reduce((acc, i) => acc + (i.quantidade || 0), 0);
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

  statusClass(status: PedidoStatus): string {
    switch (status) {
      case 'PAGO':
      case 'ENTREGUE':
        return 'status-success';
      case 'ENVIADO_PARA_ENTREGA':
        return 'status-info';
      case 'CANCELADO':
      case 'ESTORNADO':
        return 'status-danger';
      default:
        return 'status-warn';
    }
  }

  logout(): void {
    this.authService.logout();
  }
}
