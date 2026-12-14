import { Component, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { PedidoStatus } from '../../../core/models/pedido.model';

export type OrderTrackerStepState = 'completed' | 'current' | 'upcoming' | 'error';

export interface OrderTrackerStep {
  key: string;
  label: string;
  description: string;
  icon: string;
  state: OrderTrackerStepState;
}

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
});

@Component({
  selector: 'app-order-tracker',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatIconModule],
  template: `
    <mat-card
      class="tracker-card"
      appearance="outlined"
      [class.is-delivered]="status() === 'ENTREGUE'"
      [class.is-exception]="isExceptionStatus()"
      role="region"
      aria-label="Acompanhamento do pedido"
    >
      <div class="tracker-head">
        <div class="tracker-title-row">
          <mat-icon class="tracker-head-icon" aria-hidden="true">local_shipping</mat-icon>
          <h2 class="tracker-title">Acompanhamento do pedido</h2>
        </div>

        <span
          class="tracker-status-chip"
          [class.chip-success]="status() === 'ENTREGUE'"
          [class.chip-error]="isExceptionStatus()"
        >
          {{ statusChipLabel() }}
        </span>
      </div>

      <ol
        class="tracker-steps"
        role="list"
        aria-label="Etapas do pedido"
        [style.--step-count]="steps().length"
      >
        @for (step of steps(); track step.key; let isLast = $last) {
          <li
            class="tracker-step"
            [class.step-completed]="step.state === 'completed'"
            [class.step-current]="step.state === 'current'"
            [class.step-upcoming]="step.state === 'upcoming'"
            [class.step-error]="step.state === 'error'"
            [attr.aria-current]="step.state === 'current' || step.state === 'error' ? 'step' : null"
          >
            @if (!isLast) {
              <span
                class="step-connector"
                [class.connector-filled]="step.state === 'completed'"
                [class.connector-error]="isConnectorError($index)"
                aria-hidden="true"
              ></span>
            }

            <span class="step-marker" aria-hidden="true">
              <mat-icon class="step-icon">
                {{ step.state === 'completed' ? 'check' : step.icon }}
              </mat-icon>
            </span>

            <div class="step-copy">
              <span class="step-label">{{ step.label }}</span>
              <span class="step-desc">{{ step.description }}</span>
            </div>
          </li>
        }
      </ol>

      @if (exceptionMessage(); as message) {
        <p class="tracker-exception-note">
          <mat-icon aria-hidden="true">info_outline</mat-icon>
          <span>{{ message }}</span>
        </p>
      }
    </mat-card>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .tracker-card {
        padding: 20px;
        background: #ffffff;
        display: flex;
        flex-direction: column;
        gap: 18px;
      }

      .tracker-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px 16px;
        flex-wrap: wrap;
      }

      .tracker-title-row {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .tracker-head-icon {
        color: var(--mat-sys-primary, #1976d2);
        font-size: 22px;
        width: 22px;
        height: 22px;
        flex-shrink: 0;
      }

      .tracker-card.is-delivered .tracker-head-icon {
        color: #15803d;
      }

      .tracker-card.is-exception .tracker-head-icon {
        color: var(--mat-sys-error, #dc2626);
      }

      .tracker-title {
        margin: 0;
        font-size: 1.05rem;
        font-weight: 700;
        color: #111827;
      }

      .tracker-status-chip {
        display: inline-flex;
        align-items: center;
        font-size: 0.78rem;
        font-weight: 600;
        padding: 4px 10px;
        border-radius: 999px;
        background: color-mix(in srgb, var(--mat-sys-primary, #1976d2) 10%, #ffffff);
        color: var(--mat-sys-primary, #1976d2);
      }

      .tracker-status-chip.chip-success {
        background: #ecfdf5;
        color: #15803d;
      }

      .tracker-status-chip.chip-error {
        background: #fef2f2;
        color: var(--mat-sys-error, #b91c1c);
      }

      .tracker-steps {
        list-style: none;
        margin: 0;
        padding: 4px 0 0;
        display: grid;
        grid-template-columns: repeat(var(--step-count, 4), minmax(0, 1fr));
        gap: 0;
      }

      .tracker-step {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        padding: 0 8px;
      }

      .step-connector {
        position: absolute;
        top: 19px;
        left: calc(50% + 22px);
        width: calc(100% - 44px);
        height: 2px;
        background-color: #e2e8f0;
        z-index: 0;
        transition: background-color 0.2s ease;
      }

      .step-connector.connector-filled {
        background-color: var(--mat-sys-primary, #1976d2);
      }

      .tracker-card.is-delivered .step-connector.connector-filled {
        background-color: #15803d;
      }

      .step-connector.connector-error {
        background-color: var(--mat-sys-error, #dc2626);
      }

      .step-marker {
        position: relative;
        z-index: 1;
        width: 40px;
        height: 40px;
        border-radius: 999px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: #f8fafc;
        border: 2px solid #cbd5e1;
        color: #94a3b8;
        transition: background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease, color 0.2s ease;
      }

      .step-icon {
        font-size: 20px;
        width: 20px;
        height: 20px;
        flex-shrink: 0;
        overflow: visible;
      }

      .step-completed .step-marker {
        background: var(--mat-sys-primary, #1976d2);
        border-color: var(--mat-sys-primary, #1976d2);
        color: #ffffff;
      }

      .tracker-card.is-delivered .step-completed .step-marker {
        background: #15803d;
        border-color: #15803d;
        color: #ffffff;
      }

      .step-current .step-marker {
        background: color-mix(in srgb, var(--mat-sys-primary, #1976d2) 10%, #ffffff);
        border-color: var(--mat-sys-primary, #1976d2);
        color: var(--mat-sys-primary, #1976d2);
        box-shadow: 0 0 0 4px color-mix(in srgb, var(--mat-sys-primary, #1976d2) 14%, transparent);
      }

      .step-error .step-marker {
        background: #fef2f2;
        border-color: var(--mat-sys-error, #dc2626);
        color: var(--mat-sys-error, #dc2626);
        box-shadow: 0 0 0 4px rgba(220, 38, 38, 0.12);
      }

      .step-copy {
        margin-top: 10px;
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
        max-width: 100%;
      }

      .step-label {
        font-size: 0.86rem;
        font-weight: 600;
        color: #111827;
        line-height: 1.3;
      }

      .step-upcoming .step-label {
        color: #64748b;
        font-weight: 500;
      }

      .step-current .step-label {
        color: var(--mat-sys-primary, #1976d2);
        font-weight: 700;
      }

      .tracker-card.is-delivered .step-completed:last-child .step-label {
        color: #15803d;
        font-weight: 700;
      }

      .step-error .step-label {
        color: var(--mat-sys-error, #b91c1c);
        font-weight: 700;
      }

      .step-desc {
        font-size: 0.76rem;
        color: #64748b;
        line-height: 1.35;
        font-variant-numeric: tabular-nums;
      }

      .tracker-exception-note {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 0;
        padding: 10px 12px;
        border-radius: 8px;
        background: #fef2f2;
        border: 1px solid #fecaca;
        color: #991b1b;
        font-size: 0.84rem;
        line-height: 1.4;
      }

      .tracker-exception-note mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
        flex-shrink: 0;
        overflow: visible;
      }

      @media (max-width: 640px) {
        .tracker-card {
          padding: 16px;
        }

        .tracker-steps {
          grid-template-columns: minmax(0, 1fr);
          padding-top: 0;
        }

        .tracker-step {
          display: grid;
          grid-template-columns: 36px minmax(0, 1fr);
          gap: 0 12px;
          align-items: start;
          text-align: left;
          padding: 0 0 18px;
        }

        .tracker-step:last-child {
          padding-bottom: 0;
        }

        .step-marker {
          width: 36px;
          height: 36px;
        }

        .step-icon {
          font-size: 18px;
          width: 18px;
          height: 18px;
        }

        .step-connector {
          top: 38px;
          bottom: 2px;
          left: 17px;
          width: 2px;
          height: auto;
        }

        .step-copy {
          margin-top: 2px;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .step-connector,
        .step-marker {
          transition: none;
        }
      }
    `
  ]
})
export class OrderTrackerComponent {
  readonly status = input.required<PedidoStatus>();
  readonly dataCadastro = input<string | null | undefined>(null);
  readonly dataConfirmacaoPagamento = input<string | null | undefined>(null);

  readonly isExceptionStatus = computed(
    () => this.status() === 'CANCELADO' || this.status() === 'ESTORNADO'
  );

  readonly statusChipLabel = computed(() => {
    switch (this.status()) {
      case 'AGUARDANDO_PAGAMENTO':
        return 'Aguardando pagamento';
      case 'PAGO':
        return 'Pagamento confirmado';
      case 'ENVIADO_PARA_ENTREGA':
        return 'Enviado para entrega';
      case 'ENTREGUE':
        return 'Entregue';
      case 'CANCELADO':
        return 'Pedido cancelado';
      case 'ESTORNADO':
        return 'Pagamento estornado';
      default:
        return this.status();
    }
  });

  readonly exceptionMessage = computed<string | null>(() => {
    if (this.status() === 'CANCELADO') {
      return 'Este pedido foi cancelado e os itens retornaram ao estoque.';
    }
    if (this.status() === 'ESTORNADO') {
      return 'O pagamento deste pedido foi estornado e o pedido foi encerrado.';
    }
    return null;
  });

  readonly steps = computed<OrderTrackerStep[]>(() => {
    const status = this.status();
    const cadastroFmt = this.formatDateTime(this.dataCadastro());
    const confirmacaoFmt = this.formatDateTime(this.dataConfirmacaoPagamento());

    if (status === 'CANCELADO') {
      return [
        {
          key: 'PEDIDO_REALIZADO',
          label: 'Pedido realizado',
          description: cadastroFmt ?? 'Pedido registrado',
          icon: 'receipt_long',
          state: 'completed'
        },
        {
          key: 'CANCELADO',
          label: 'Pedido cancelado',
          description: 'Pedido encerrado',
          icon: 'cancel',
          state: 'error'
        }
      ];
    }

    if (status === 'ESTORNADO') {
      const steps: OrderTrackerStep[] = [
        {
          key: 'PEDIDO_REALIZADO',
          label: 'Pedido realizado',
          description: cadastroFmt ?? 'Pedido registrado',
          icon: 'receipt_long',
          state: 'completed'
        }
      ];

      if (confirmacaoFmt) {
        steps.push({
          key: 'PAGO',
          label: 'Pagamento confirmado',
          description: confirmacaoFmt,
          icon: 'payments',
          state: 'completed'
        });
      }

      steps.push({
        key: 'ESTORNADO',
        label: 'Pagamento estornado',
        description: 'Valor devolvido',
        icon: 'replay',
        state: 'error'
      });

      return steps;
    }

    const activeIndex = this.normalFlowIndex(status);
    const entregue = status === 'ENTREGUE';

    const stateFor = (idx: number): OrderTrackerStepState => {
      if (entregue || idx < activeIndex) {
        return 'completed';
      }
      if (idx === activeIndex) {
        return 'current';
      }
      return 'upcoming';
    };

    return [
      {
        key: 'AGUARDANDO_PAGAMENTO',
        label: 'Pedido realizado',
        description: cadastroFmt ?? 'Pedido registrado',
        icon: 'receipt_long',
        state: stateFor(0)
      },
      {
        key: 'PAGO',
        label: 'Pagamento confirmado',
        description:
          activeIndex >= 1
            ? confirmacaoFmt ?? 'Confirmado'
            : 'Aguardando confirmação',
        icon: 'payments',
        state: stateFor(1)
      },
      {
        key: 'ENVIADO_PARA_ENTREGA',
        label: 'Enviado para entrega',
        description:
          activeIndex > 2
            ? 'Despachado'
            : activeIndex === 2
              ? 'Em trânsito'
              : 'Preparando envio',
        icon: 'local_shipping',
        state: stateFor(2)
      },
      {
        key: 'ENTREGUE',
        label: 'Entregue',
        description: entregue ? 'Pedido entregue' : 'Aguardando entrega',
        icon: 'inventory_2',
        state: stateFor(3)
      }
    ];
  });

  isConnectorError(index: number): boolean {
    const list = this.steps();
    const next = list[index + 1];
    return next?.state === 'error';
  }

  private normalFlowIndex(status: PedidoStatus): number {
    switch (status) {
      case 'AGUARDANDO_PAGAMENTO':
        return 0;
      case 'PAGO':
        return 1;
      case 'ENVIADO_PARA_ENTREGA':
        return 2;
      case 'ENTREGUE':
        return 3;
      default:
        return 0;
    }
  }

  private formatDateTime(value: string | null | undefined): string | null {
    if (!value) {
      return null;
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return null;
    }
    return DATE_TIME_FORMATTER.format(parsed);
  }
}
