import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { finalize } from 'rxjs';

import { DashboardService } from '../../core/services/dashboard.service';
import { DashboardAdminResponseDTO, ReceitaDiariaDTO } from '../../core/models/dashboard.model';
import { PedidoStatus } from '../../core/models/pedido.model';
import { ImageThumbnailComponent } from '../../shared/components/image-thumbnail/image-thumbnail.component';

export interface BarraGrafico {
  label: string;
  tooltip: string;
  receita: number;
  pedidos: number;
  alturaPct: number;
}

@Component({
  selector: 'app-dashboard-admin',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatDividerModule,
    ImageThumbnailComponent
  ],
  templateUrl: './dashboard-admin.component.html',
  styleUrls: ['./dashboard-admin.component.css']
})
export class DashboardAdminComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);

  private readonly priceFormatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });

  readonly periodos = [
    { valor: 7, label: '7 dias' },
    { valor: 30, label: '30 dias' },
    { valor: 90, label: '90 dias' },
    { valor: 365, label: '12 meses' }
  ];

  readonly periodoSelecionado = signal<number>(30);
  readonly carregando = signal<boolean>(true);
  readonly erro = signal<string | null>(null);
  readonly dados = signal<DashboardAdminResponseDTO | null>(null);

  readonly totalAcoesPendentes = computed(() => {
    const kpis = this.dados()?.kpis;
    if (!kpis) {
      return 0;
    }
    return kpis.pedidosAguardandoPagamento + kpis.pedidosProntosParaEnvio;
  });

  readonly totalStatusPeriodo = computed(() => {
    const lista = this.dados()?.pedidosPorStatus ?? [];
    return lista.reduce((acc, item) => acc + item.quantidade, 0);
  });

  readonly barrasGrafico = computed<BarraGrafico[]>(() => {
    const serie = this.dados()?.receitaPorDia ?? [];
    if (serie.length === 0) {
      return [];
    }

    const agrupado = this.agruparSerieSeNecessario(serie, this.periodoSelecionado());
    const maxReceita = agrupado.reduce((max, item) => Math.max(max, item.receita), 0);

    return agrupado.map((item) => {
      const alturaPct =
        maxReceita > 0 && item.receita > 0
          ? Math.max(8, Math.round((item.receita / maxReceita) * 100))
          : 0;

      return {
        label: item.label,
        receita: item.receita,
        pedidos: item.pedidos,
        alturaPct,
        tooltip: `${item.tooltipLabel}: ${this.formatPrice(item.receita)} (${item.pedidos} ${
          item.pedidos === 1 ? 'pedido' : 'pedidos'
        })`
      };
    });
  });

  readonly possuiReceitaNoGrafico = computed(() =>
    this.barrasGrafico().some((barra) => barra.receita > 0)
  );

  ngOnInit(): void {
    this.carregar(this.periodoSelecionado());
  }

  alterarPeriodo(dias: number): void {
    if (this.periodoSelecionado() === dias && this.dados()) {
      return;
    }
    this.periodoSelecionado.set(dias);
    this.carregar(dias);
  }

  carregar(dias = this.periodoSelecionado()): void {
    this.carregando.set(true);
    this.erro.set(null);

    this.dashboardService
      .obterResumo(dias)
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: (res) => {
          this.dados.set(res);
        },
        error: () => {
          this.erro.set('Não foi possível carregar os indicadores do dashboard.');
        }
      });
  }

  percentualStatus(quantidade: number): number {
    const total = this.totalStatusPeriodo();
    if (total <= 0 || quantidade <= 0) {
      return 0;
    }
    return Math.round((quantidade / total) * 100);
  }

  formatPrice(value: number | null | undefined): string {
    return this.priceFormatter.format(value ?? 0);
  }

  statusLabel(status: PedidoStatus): string {
    switch (status) {
      case 'AGUARDANDO_PAGAMENTO':
        return 'Aguardando Pagamento';
      case 'PAGO':
        return 'Pago (Preparar Envio)';
      case 'ENVIADO_PARA_ENTREGA':
        return 'Em Entrega';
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
      case 'AGUARDANDO_PAGAMENTO':
        return 'st-warn';
      case 'PAGO':
        return 'st-info';
      case 'ENVIADO_PARA_ENTREGA':
        return 'st-primary';
      case 'ENTREGUE':
        return 'st-success';
      case 'CANCELADO':
      case 'ESTORNADO':
        return 'st-danger';
      default:
        return 'st-neutral';
    }
  }

  private agruparSerieSeNecessario(
    serie: ReceitaDiariaDTO[],
    periodoDias: number
  ): Array<{ label: string; tooltipLabel: string; pedidos: number; receita: number }> {
    if (periodoDias <= 30) {
      const passo = periodoDias <= 7 ? 1 : 5;
      return serie.map((item, idx) => {
        const [, mes, dia] = item.data.split('-');
        const dataCurta = `${dia}/${mes}`;
        const mostrarLabel = idx === 0 || idx === serie.length - 1 || idx % passo === 0;
        return {
          label: mostrarLabel ? dataCurta : '',
          tooltipLabel: dataCurta,
          pedidos: item.pedidos,
          receita: item.receita
        };
      });
    }

    // Para 90 ou 365 dias, agrupa em até 12 blocos equilibrados para visualização limpa
    const buckets = periodoDias <= 90 ? 12 : 12;
    const tamanho = Math.ceil(serie.length / buckets);
    const result: Array<{ label: string; tooltipLabel: string; pedidos: number; receita: number }> = [];

    for (let i = 0; i < serie.length; i += tamanho) {
      const slice = serie.slice(i, i + tamanho);
      const first = slice[0].data.split('-');
      const last = slice[slice.length - 1].data.split('-');
      const pedidos = slice.reduce((acc, item) => acc + item.pedidos, 0);
      const receita = slice.reduce((acc, item) => acc + item.receita, 0);
      const label = periodoDias > 90 ? `${first[1]}/${first[0].slice(2)}` : `${first[2]}/${first[1]}`;
      const tooltipLabel = `${first[2]}/${first[1]} a ${last[2]}/${last[1]}`;
      result.push({ label, tooltipLabel, pedidos, receita });
    }
    return result;
  }
}
