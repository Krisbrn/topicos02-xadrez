import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { AvaliacaoResumoDTO } from '../../../../core/models/avaliacao.model';
import { StarRatingComponent } from '../../../../shared/components/star-rating/star-rating.component';

@Component({
  selector: 'app-avaliacoes-resumo',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatButtonModule, StarRatingComponent],
  template: `
    <div class="resumo-card">
      <div class="resumo-score">
        <div class="score-value">{{ resumo.mediaEstrelas | number: '1.1-1' }}</div>
        <app-star-rating
          [value]="resumo.mediaEstrelas"
          [readonly]="true"
          size="md"
        ></app-star-rating>
        <span class="score-count">
          {{ resumo.totalAvaliacoes }}
          {{ resumo.totalAvaliacoes === 1 ? 'avaliação' : 'avaliações' }}
        </span>
      </div>

      <div class="resumo-bars" role="list" aria-label="Distribuição de notas por estrela">
        @for (item of resumo.distribuicao; track item.nota) {
          <button
            type="button"
            class="bar-row"
            [class.active]="notaSelecionada === item.nota"
            [disabled]="item.quantidade === 0 && notaSelecionada !== item.nota"
            (click)="toggleNota(item.nota)"
            [attr.aria-pressed]="notaSelecionada === item.nota"
            [attr.aria-label]="'Filtrar avaliações com ' + item.nota + ' estrelas (' + item.quantidade + ')'"
          >
            <span class="bar-label">
              {{ item.nota }}
              <mat-icon class="mini-star" aria-hidden="true">star</mat-icon>
            </span>

            <div class="bar-track" aria-hidden="true">
              <div class="bar-fill" [style.width.%]="item.percentual"></div>
            </div>

            <span class="bar-count">{{ item.quantidade }}</span>
          </button>
        }
      </div>
    </div>
  `,
  styles: [`
    .resumo-card {
      display: grid;
      grid-template-columns: minmax(150px, 210px) 1fr;
      gap: 24px;
      align-items: center;
      padding: 20px 24px;
      border-radius: 14px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
    }

    .resumo-score {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 6px;
      padding-right: 16px;
      border-right: 1px solid #e2e8f0;
    }

    .score-value {
      font-size: 2.75rem;
      font-weight: 700;
      line-height: 1;
      color: #0f172a;
      letter-spacing: -0.03em;
    }

    .score-count {
      font-size: 0.84rem;
      color: #64748b;
    }

    .resumo-bars {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .bar-row {
      display: grid;
      grid-template-columns: 44px 1fr 40px;
      align-items: center;
      gap: 10px;
      background: transparent;
      border: 1px solid transparent;
      border-radius: 8px;
      padding: 4px 8px;
      cursor: pointer;
      transition: background-color 0.15s ease, border-color 0.15s ease;
    }

    .bar-row:hover:not(:disabled) {
      background-color: #f8fafc;
      border-color: #cbd5e1;
    }

    .bar-row.active {
      background-color: #eff6ff;
      border-color: #0284c7;
    }

    .bar-row:disabled {
      cursor: default;
      opacity: 0.55;
    }

    .bar-label {
      display: inline-flex;
      align-items: center;
      justify-content: flex-end;
      gap: 2px;
      font-size: 0.85rem;
      font-weight: 600;
      color: #334155;
    }

    .mini-star {
      font-size: 15px;
      width: 15px;
      height: 15px;
      color: #f59e0b;
    }

    .bar-track {
      height: 10px;
      border-radius: 999px;
      background-color: #e2e8f0;
      overflow: hidden;
    }

    .bar-fill {
      height: 100%;
      border-radius: 999px;
      background-color: #f59e0b;
      transition: width 0.25s ease;
    }

    .bar-count {
      font-size: 0.82rem;
      font-weight: 500;
      color: #475569;
      text-align: right;
    }

    @media (max-width: 640px) {
      .resumo-card {
        grid-template-columns: minmax(0, 1fr);
        gap: 16px;
        padding: 16px;
      }

      .resumo-score {
        border-right: none;
        border-bottom: 1px solid #e2e8f0;
        padding-right: 0;
        padding-bottom: 14px;
      }
    }

    @media (pointer: coarse) {
      .bar-row {
        min-height: 40px;
        padding: 6px 8px;
      }
    }
  `]
})
export class AvaliacoesResumoComponent {
  @Input({ required: true }) resumo!: AvaliacaoResumoDTO;
  @Input() notaSelecionada: number | null = null;
  @Output() notaSelecionadaChange = new EventEmitter<number | null>();

  toggleNota(nota: number): void {
    this.notaSelecionadaChange.emit(this.notaSelecionada === nota ? null : nota);
  }
}
