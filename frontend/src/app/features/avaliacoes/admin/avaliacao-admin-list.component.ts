import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';

import { AvaliacaoAdminResponseDTO } from '../../../core/models/avaliacao.model';
import { AvaliacaoService } from '../../../core/services/avaliacao.service';
import { StarRatingComponent } from '../../../shared/components/star-rating/star-rating.component';
import {
  ConfirmDialogComponent,
  ConfirmDialogData
} from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import {
  ImagePreviewDialogComponent,
  ImagePreviewDialogData
} from '../../../shared/components/image-preview-dialog/image-preview-dialog.component';
import { resolveImageUrl } from '../../../shared/utils/image-url.utils';

@Component({
  selector: 'app-avaliacao-admin-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatFormFieldModule,
    MatProgressBarModule,
    MatPaginatorModule,
    MatTooltipModule,
    MatDialogModule,
    StarRatingComponent
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>Moderação de Avaliações</h1>
          <p class="subtitle">Acompanhe feedbacks de clientes e remova conteúdo impróprio.</p>
        </div>

        <div class="filters-row">
          <mat-form-field appearance="outline" class="filter-field" subscriptSizing="dynamic">
            <mat-label>Nota</mat-label>
            <mat-select [value]="filtroNota()" (selectionChange)="onNotaChange($event.value)">
              <mat-option [value]="null">Todas as notas</mat-option>
              <mat-option [value]="5">5 estrelas</mat-option>
              <mat-option [value]="4">4 estrelas</mat-option>
              <mat-option [value]="3">3 estrelas</mat-option>
              <mat-option [value]="2">2 estrelas</mat-option>
              <mat-option [value]="1">1 estrela</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field" subscriptSizing="dynamic">
            <mat-label>Visibilidade</mat-label>
            <mat-select [value]="apenasAtivas()" (selectionChange)="onStatusChange($event.value)">
              <mat-option [value]="null">Todas</mat-option>
              <mat-option [value]="true">Somente ativas</mat-option>
            </mat-select>
          </mat-form-field>

          <button mat-icon-button type="button" (click)="carregar()" matTooltip="Recarregar">
            <mat-icon>refresh</mat-icon>
          </button>
        </div>
      </div>

      @if (carregando()) {
        <mat-progress-bar mode="indeterminate"></mat-progress-bar>
      }

      @if (erro()) {
        <mat-card class="state-card" appearance="outlined">
          <mat-icon>cloud_off</mat-icon>
          <p>{{ erro() }}</p>
          <button mat-flat-button color="primary" type="button" (click)="carregar()">Tentar novamente</button>
        </mat-card>
      } @else if (!carregando() && items().length === 0) {
        <mat-card class="state-card" appearance="outlined">
          <mat-icon>rate_review</mat-icon>
          <h3>Nenhuma avaliação encontrada</h3>
          <p>Ajuste os filtros ou aguarde novas avaliações de pedidos entregues.</p>
        </mat-card>
      } @else {
        <mat-card class="table-card" appearance="outlined">
          <div class="table-responsive">
            <table mat-table [dataSource]="items()" class="full-table">
              <ng-container matColumnDef="produto">
                <th mat-header-cell *matHeaderCellDef>Produto / Pedido</th>
                <td mat-cell *matCellDef="let av">
                  <div class="cell-stack">
                    <strong>{{ av.jogoNome }}</strong>
                    <span class="cell-sub">
                      Pedido <a [routerLink]="['/admin/pedidos', av.pedidoId]">#{{ av.pedidoId }}</a>
                    </span>
                  </div>
                </td>
              </ng-container>

              <ng-container matColumnDef="autor">
                <th mat-header-cell *matHeaderCellDef>Cliente</th>
                <td mat-cell *matCellDef="let av">
                  <div class="cell-stack">
                    <span>{{ av.usuarioNome || 'Usuário #' + av.usuarioId }}</span>
                    <span class="cell-sub">{{ av.usuarioEmail }}</span>
                  </div>
                </td>
              </ng-container>

              <ng-container matColumnDef="avaliacao">
                <th mat-header-cell *matHeaderCellDef>Avaliação</th>
                <td mat-cell *matCellDef="let av">
                  <div class="review-cell">
                    <app-star-rating [value]="av.nota" [readonly]="true" size="sm"></app-star-rating>
                    @if (av.titulo) {
                      <strong>{{ av.titulo }}</strong>
                    }
                    @if (av.comentario) {
                      <p class="comment-preview">{{ av.comentario }}</p>
                    }
                    @if (av.imagens.length > 0) {
                      <div class="thumb-strip">
                        @for (img of av.imagens; track img.id) {
                          <button
                            type="button"
                            class="mini-thumb-btn"
                            (click)="abrirFotos(av)"
                            aria-label="Ver fotos da avaliação"
                          >
                            <img [src]="resolverUrl(img.url)" alt="Foto da avaliação" />
                          </button>
                        }
                      </div>
                    }
                  </div>
                </td>
              </ng-container>

              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Status</th>
                <td mat-cell *matCellDef="let av">
                  <span class="status-pill" [class.moderated]="!av.acessivelFrontend">
                    {{ av.acessivelFrontend ? 'Ativa' : 'Moderada' }}
                  </span>
                </td>
              </ng-container>

              <ng-container matColumnDef="data">
                <th mat-header-cell *matHeaderCellDef>Data</th>
                <td mat-cell *matCellDef="let av">
                  {{ av.dataCadastro | date: 'dd/MM/yyyy HH:mm' }}
                </td>
              </ng-container>

              <ng-container matColumnDef="acoes">
                <th mat-header-cell *matHeaderCellDef>Ações</th>
                <td mat-cell *matCellDef="let av" class="acoes-td">
                  @if (av.acessivelFrontend) {
                    <button
                      mat-icon-button
                      color="warn"
                      type="button"
                      matTooltip="Moderar / remover avaliação"
                      (click)="confirmarModeracao(av)"
                    >
                      <mat-icon>gavel</mat-icon>
                    </button>
                  } @else {
                    <span class="cell-sub">Removida</span>
                  }
                </td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
              <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
            </table>
          </div>

          <mat-paginator
            [length]="totalElements()"
            [pageIndex]="page()"
            [pageSize]="size()"
            [pageSizeOptions]="[10, 20, 50]"
            (page)="onPage($event)"
          ></mat-paginator>
        </mat-card>
      }
    </div>
  `,
  styles: [`
    .page-container {
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      flex-wrap: wrap;
      gap: 16px;
    }

    .page-header h1 {
      margin: 0;
      font-size: 1.6rem;
      font-weight: 700;
      color: #0f172a;
    }

    .subtitle {
      margin: 4px 0 0;
      color: #64748b;
      font-size: 0.9rem;
    }

    .filters-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      max-width: 100%;
    }

    .filter-field {
      flex: 1 1 140px;
      width: 170px;
      min-width: 0;
    }

    .table-card {
      border-radius: 14px;
      overflow: hidden;
    }

    .table-responsive {
      overflow-x: auto;
    }

    .full-table {
      width: 100%;
    }

    .cell-stack {
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding: 8px 0;
    }

    .cell-sub {
      font-size: 0.78rem;
      color: #64748b;
    }

    .review-cell {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 10px 0;
      max-width: 380px;
    }

    .comment-preview {
      margin: 0;
      font-size: 0.84rem;
      color: #334155;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .thumb-strip {
      display: flex;
      gap: 6px;
      margin-top: 4px;
    }

    .mini-thumb-btn {
      width: 40px;
      height: 40px;
      padding: 0;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      overflow: hidden;
      cursor: pointer;
    }

    .mini-thumb-btn img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .status-pill {
      display: inline-block;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 0.76rem;
      font-weight: 600;
      background-color: #dcfce7;
      color: #166534;
    }

    .status-pill.moderated {
      background-color: #fee2e2;
      color: #991b1b;
    }

    .state-card {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 10px;
      padding: 40px 20px;
      border-radius: 14px;
    }

    .state-card mat-icon {
      font-size: 40px;
      width: 40px;
      height: 40px;
      color: #94a3b8;
    }
  `]
})
export class AvaliacaoAdminListComponent implements OnInit {
  private readonly avaliacaoService = inject(AvaliacaoService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly displayedColumns = ['produto', 'autor', 'avaliacao', 'status', 'data', 'acoes'];

  readonly items = signal<AvaliacaoAdminResponseDTO[]>([]);
  readonly totalElements = signal<number>(0);
  readonly page = signal<number>(0);
  readonly size = signal<number>(20);
  readonly filtroNota = signal<number | null>(null);
  readonly apenasAtivas = signal<boolean | null>(true);
  readonly carregando = signal<boolean>(false);
  readonly erro = signal<string | null>(null);

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.carregando.set(true);
    this.erro.set(null);

    this.avaliacaoService
      .listarAdmin({
        nota: this.filtroNota(),
        apenasAtivas: this.apenasAtivas(),
        page: this.page(),
        size: this.size()
      })
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: (resp) => {
          this.items.set(resp.items);
          this.totalElements.set(resp.totalElements);
        },
        error: () => {
          this.erro.set('Erro ao carregar avaliações para moderação.');
        }
      });
  }

  onNotaChange(nota: number | null): void {
    this.filtroNota.set(nota);
    this.page.set(0);
    this.carregar();
  }

  onStatusChange(status: boolean | null): void {
    this.apenasAtivas.set(status);
    this.page.set(0);
    this.carregar();
  }

  onPage(event: PageEvent): void {
    this.page.set(event.pageIndex);
    this.size.set(event.pageSize);
    this.carregar();
  }

  confirmarModeracao(av: AvaliacaoAdminResponseDTO): void {
    const data: ConfirmDialogData = {
      titulo: `Moderar avaliação #${av.id}`,
      mensagem:
        'Esta ação ocultará a avaliação da loja e removerá permanentemente suas imagens anexadas. Deseja continuar?',
      botaoConfirmar: 'Remover avaliação',
      botaoCancelar: 'Cancelar'
    };

    const ref = this.dialog.open(ConfirmDialogComponent, {
      data,
      width: '440px',
      maxWidth: '95vw'
    });

    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) {
        return;
      }
      this.avaliacaoService.moderarAdmin(av.id).subscribe({
        next: () => {
          this.snackBar.open('Avaliação moderada e removida da loja.', 'OK', { duration: 3500 });
          this.carregar();
        }
      });
    });
  }

  abrirFotos(av: AvaliacaoAdminResponseDTO): void {
    if (!av.imagens.length) {
      return;
    }
    const [principal, ...demais] = av.imagens;
    const data: ImagePreviewDialogData = {
      titulo: av.titulo || `Avaliação #${av.id}`,
      subtitulo: `${av.jogoNome} • ${av.nota}/5 estrelas`,
      descricao: av.comentario ?? undefined,
      imagemUrl: principal.url,
      galeria: demais.map((img, idx) => ({ label: `Foto ${idx + 2}`, imagemUrl: img.url }))
    };

    this.dialog.open(ImagePreviewDialogComponent, {
      data,
      width: '700px',
      maxWidth: '95vw'
    });
  }

  resolverUrl(url: string): string {
    return resolveImageUrl(url) ?? '';
  }
}
